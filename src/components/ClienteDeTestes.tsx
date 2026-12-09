import { useRef, useState } from 'react';
import { Play, Send, Trash2 } from 'lucide-react';
import type { FalhaDoPedido } from '../labs/nodeSimulado';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import { ehResposta, montarPedido, tamanho, type ItemDaColecao, type LinhaDoCabecalho } from '../labs/clienteHttp';
import { useMontado } from '../hooks/useMontado';

/**
 * O cliente de testes dos laboratórios de servidor: método, endereço, corpo,
 * cabeçalhos, a linha de status com o código e o tamanho, e uma coleção de
 * pedidos salvos que roda de uma vez — o arranjo que todo cliente de testes
 * de API tem, sem a marca de nenhum.
 *
 * Mora fora das telas porque é um programa só: o servidor de Node da
 * CC-BE001 e o de .NET da CC-BE002 o usam igual, e duas cópias dariam dois
 * clientes diferentes. Quem decide para onde o pedido vai — e o registra
 * para as tarefas — é a tela, por `enviar`.
 */

const CORES_DO_STATUS = (s: number) => (s >= 500 ? '#F2A099' : s >= 400 ? '#E8C468' : s >= 300 ? '#8EC5FF' : '#7FD08A');

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
const METODOS: Metodo[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

const bonito = (r: RespostaHttp) => {
  const tipo = r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';
  if (/json/.test(tipo)) {
    try { return JSON.stringify(JSON.parse(r.corpo), null, 2); } catch { return r.corpo; }
  }
  return r.corpo;
};

export default function ClienteDeTestes({ porta, colecao, aoMudarColecao, enviar: enviarAoServidor, aoAvisar }: {
  /** A porta do servidor do laboratório: 3000 no Node, 5000 no .NET. */
  porta: number;
  colecao: ItemDaColecao[];
  aoMudarColecao: (f: (c: ItemDaColecao[]) => ItemDaColecao[]) => void;
  /** Manda o pedido ao servidor de pé e devolve a resposta; `rodada` marca o que saiu da coleção. */
  enviar: (p: PedidoHttp, rodada?: number) => Promise<RespostaHttp | FalhaDoPedido>;
  aoAvisar: (texto: string) => void;
}) {
  const montado = useMontado();
  const [metodo, setMetodo] = useState<Metodo>('GET');
  const [url, setUrl] = useState(`http://localhost:${porta}/`);
  const [modo, setModo] = useState<'nenhum' | 'json' | 'texto'>('json');
  const [corpo, setCorpo] = useState('');
  const [linhasDoCabecalho, setLinhasDoCabecalho] = useState<LinhaDoCabecalho[]>([{ chave: '', valor: '' }]);
  const [abaDoPedido, setAbaDoPedido] = useState<'corpo' | 'cabecalhos' | 'colecao'>('corpo');
  const [abaDaResposta, setAbaDaResposta] = useState<'corpo' | 'cabecalhos'>('corpo');
  const [resposta, setResposta] = useState<{ r: RespostaHttp | FalhaDoPedido; ms: number } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [nomeNovo, setNomeNovo] = useState('');
  const [resultadosDaRodada, setResultadosDaRodada] = useState<{ nome: string; r: RespostaHttp | FalhaDoPedido }[] | null>(null);
  const rodadas = useRef(0);
  const setColecao = aoMudarColecao;
  const setAviso = aoAvisar;

  const enviar = async () => {
    setEnviando(true);
    const inicio = performance.now();
    const p = montarPedido(metodo, url, corpo, modo, linhasDoCabecalho, porta);
    const r = 'falha' in p ? p : await enviarAoServidor(p);
    if (!montado.current) return;
    setResposta({ r, ms: Math.max(1, Math.round(performance.now() - inicio)) });
    setEnviando(false);
  };

  const salvarNaColecao = () => {
    const nome = nomeNovo.trim() || `${metodo} ${url.replace(/^https?:\/\/[^/]+/, '') || '/'}`;
    setColecao(c => [...c, {
      nome, metodo, url, corpo: metodo === 'GET' || metodo === 'HEAD' || modo === 'nenhum' ? '' : corpo,
      cabecalhos: linhasDoCabecalho.filter(l => l.chave.trim()).map(l => [l.chave.trim(), l.valor] as [string, string]),
    }]);
    setNomeNovo('');
    setAviso(`"${nome}" foi para a coleção.`);
  };

  const abrirItem = (i: ItemDaColecao) => {
    setMetodo(i.metodo as Metodo);
    setUrl(i.url);
    setCorpo(i.corpo);
    setModo(i.corpo ? 'json' : 'nenhum');
    setLinhasDoCabecalho([...i.cabecalhos.map(([chave, valor]) => ({ chave, valor })), { chave: '', valor: '' }]);
    setAbaDoPedido('corpo');
  };

  const rodarColecao = async () => {
    rodadas.current += 1;
    const id = rodadas.current;
    setEnviando(true);
    const resultados: { nome: string; r: RespostaHttp | FalhaDoPedido }[] = [];
    for (const i of colecao) {
      const tipo = i.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type');
      const p = montarPedido(i.metodo, i.url, i.corpo, i.corpo ? (tipo && !/json/.test(tipo[1]) ? 'texto' : 'json') : 'nenhum',
        i.cabecalhos.map(([chave, valor]) => ({ chave, valor })), porta);
      const r = 'falha' in p ? p : await enviarAoServidor(p, id);
      if (!montado.current) return;
      resultados.push({ nome: i.nome, r });
    }
    setResultadosDaRodada(resultados);
    setEnviando(false);
  };

  return (
    <>
      <style>{CSS_DO_CLIENTE}</style>
    <section className="sv-cliente" aria-label="Cliente de testes">
      <form className="sv-pedido" onSubmit={e => { e.preventDefault(); void enviar(); }}>
        <select value={metodo} onChange={e => setMetodo(e.target.value as Metodo)} aria-label="Método"
          className={`sv-m-${metodo.toLowerCase()}`}>
          {METODOS.map(m => <option key={m}>{m}</option>)}
        </select>
        <input value={url} onChange={e => setUrl(e.target.value)} aria-label="Endereço" spellCheck={false} />
        <button type="submit" disabled={enviando} className="sv-enviar"><Send className="w-3.5 h-3.5" /> Enviar</button>
      </form>
      <div className="sv-guias" role="tablist" aria-label="Partes do pedido">
        <button role="tab" aria-selected={abaDoPedido === 'corpo'} onClick={() => setAbaDoPedido('corpo')}>Corpo</button>
        <button role="tab" aria-selected={abaDoPedido === 'cabecalhos'} onClick={() => setAbaDoPedido('cabecalhos')}>
          Cabeçalhos{linhasDoCabecalho.filter(l => l.chave.trim()).length > 0 ? ` (${linhasDoCabecalho.filter(l => l.chave.trim()).length})` : ''}
        </button>
        <button role="tab" aria-selected={abaDoPedido === 'colecao'} onClick={() => setAbaDoPedido('colecao')}>
          Coleção{colecao.length > 0 ? ` (${colecao.length})` : ''}
        </button>
      </div>
      {abaDoPedido === 'corpo' && (
        <div className="sv-corpo">
          <div className="sv-modos" role="radiogroup" aria-label="Tipo do corpo">
            {(['nenhum', 'json', 'texto'] as const).map(m => (
              <label key={m}>
                <input type="radio" name="modo" checked={modo === m} onChange={() => setModo(m)} />
                {m === 'nenhum' ? 'Nenhum' : m === 'json' ? 'JSON' : 'Texto'}
              </label>
            ))}
          </div>
          {modo !== 'nenhum' && (metodo === 'GET' || metodo === 'HEAD') && (
            <p className="sv-nota">Um {metodo} não leva corpo: o que estiver aqui não vai junto.</p>
          )}
          <textarea value={corpo} onChange={e => setCorpo(e.target.value)} disabled={modo === 'nenhum'}
            aria-label="Corpo do pedido" spellCheck={false} placeholder={modo === 'json' ? '{ "nome": "..." }' : ''} />
        </div>
      )}
      {abaDoPedido === 'cabecalhos' && (
        <div className="sv-cabecalhos">
          {linhasDoCabecalho.map((l, i) => (
            <div key={i} className="sv-cab">
              <input value={l.chave} placeholder="Nome" aria-label={`Nome do cabeçalho ${i + 1}`}
                onChange={e => setLinhasDoCabecalho(ls => {
                  const n = ls.map((x, k) => (k === i ? { ...x, chave: e.target.value } : x));
                  return i === ls.length - 1 && e.target.value ? [...n, { chave: '', valor: '' }] : n;
                })} />
              <input value={l.valor} placeholder="Valor" aria-label={`Valor do cabeçalho ${i + 1}`}
                onChange={e => setLinhasDoCabecalho(ls => ls.map((x, k) => (k === i ? { ...x, valor: e.target.value } : x)))} />
              {i < linhasDoCabecalho.length - 1 && (
                <button onClick={() => setLinhasDoCabecalho(ls => ls.filter((_, k) => k !== i))} aria-label={`Tirar o cabeçalho ${l.chave}`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {abaDoPedido === 'colecao' && (
        <div className="sv-colecao">
          <div className="sv-salvar">
            <input value={nomeNovo} onChange={e => setNomeNovo(e.target.value)} placeholder="Nome do pedido" aria-label="Nome do pedido" />
            <button onClick={salvarNaColecao}>Salvar na coleção</button>
          </div>
          {colecao.length === 0 && <p className="sv-nota">Monte um pedido e salve: a coleção roda inteira de uma vez.</p>}
          <ol>
            {colecao.map((i, k) => (
              <li key={k}>
                <button className="sv-item" onClick={() => abrirItem(i)}>
                  <span className={`sv-m sv-m-${i.metodo.toLowerCase()}`}>{i.metodo}</span> {i.nome}
                </button>
                <button onClick={() => setColecao(c => c.filter((_, x) => x !== k))} aria-label={`Tirar ${i.nome} da coleção`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ol>
          {colecao.length > 0 && (
            <button className="sv-rodar" onClick={() => { void rodarColecao(); }} disabled={enviando}>
              <Play className="w-3.5 h-3.5" /> Rodar a coleção
            </button>
          )}
          {resultadosDaRodada && (
            <ul className="sv-rodada" aria-label="Resultado da rodada">
              {resultadosDaRodada.map((x, k) => (
                <li key={k}>
                  <span style={{ color: ehResposta(x.r) ? CORES_DO_STATUS(x.r.status) : '#F2A099' }}>
                    {ehResposta(x.r) ? x.r.status : 'erro'}
                  </span> {x.nome}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="sv-resposta" aria-live="polite" aria-label="Resposta">
        {!resposta && <p className="sv-nota">A resposta aparece aqui.</p>}
        {resposta && !ehResposta(resposta.r) && (
          <p className="sv-falha">Erro: {resposta.r.mensagem}</p>
        )}
        {resposta && ehResposta(resposta.r) && (
          <>
            <div className="sv-status">
              <strong style={{ color: CORES_DO_STATUS(resposta.r.status) }}>{resposta.r.status} {resposta.r.mensagem}</strong>
              <span>{resposta.ms} ms</span>
              <span>{tamanho(resposta.r.bytes)}</span>
            </div>
            <div className="sv-guias" role="tablist" aria-label="Partes da resposta">
              <button role="tab" aria-selected={abaDaResposta === 'corpo'} onClick={() => setAbaDaResposta('corpo')}>Corpo</button>
              <button role="tab" aria-selected={abaDaResposta === 'cabecalhos'} onClick={() => setAbaDaResposta('cabecalhos')}>
                Cabeçalhos ({resposta.r.cabecalhos.length})
              </button>
            </div>
            {abaDaResposta === 'corpo'
              ? <pre className="sv-corpo-resp">{bonito(resposta.r) || <span className="sv-nota">(sem corpo)</span>}</pre>
              : (
                <table className="sv-tab-cab">
                  <tbody>
                    {resposta.r.cabecalhos.map(([k, v], i) => <tr key={i}><th>{k}</th><td>{v}</td></tr>)}
                  </tbody>
                </table>
              )}
          </>
        )}
      </div>
    </section>
    </>
  );
}

const CSS_DO_CLIENTE = `
.sv-cliente { width: 400px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-left: 1px solid #2A2F3A; background: #1B1E24; min-height: 0; overflow: auto; color: #D7DCE6; font-size: 12px; }
.sv-pedido { display: flex; gap: 4px; }
.sv-pedido select, .sv-pedido input, .sv-salvar input, .sv-cab input {
  background: #0F1217; color: #D7DCE6; border: 1px solid #343A46; border-radius: 4px; padding: 6px 7px; font: inherit;
  font-family: ui-monospace, monospace; }
.sv-pedido select { font-weight: 700; }
.sv-pedido input { flex: 1; min-width: 0; }
.sv-enviar { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 6px 12px;
  font-weight: 700; background: #2563EB; color: #FFFFFF; cursor: pointer; }
.sv-enviar:disabled { opacity: .5; }
.sv-m-get { color: #7FD08A; } .sv-m-post { color: #E8C468; } .sv-m-put { color: #8EC5FF; }
.sv-m-patch { color: #C9A5FF; } .sv-m-delete { color: #F2A099; } .sv-m-head { color: #9AD8D2; }
.sv-guias { display: flex; gap: 2px; border-bottom: 1px solid #343A46; }
.sv-guias button { border: 0; background: none; color: #A8B0C2; padding: 5px 9px; font-size: 12px; cursor: pointer;
  border-bottom: 2px solid transparent; }
.sv-guias button[aria-selected="true"] { color: #FFFFFF; border-bottom-color: #2563EB; }
.sv-corpo { display: flex; flex-direction: column; gap: 5px; }
.sv-modos { display: flex; gap: 12px; }
.sv-modos label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.sv-corpo textarea { min-height: 96px; resize: vertical; background: #0F1217; color: #D7DCE6; border: 1px solid #343A46;
  border-radius: 4px; padding: 6px; font-family: ui-monospace, monospace; font-size: 12px; }
.sv-corpo textarea:disabled { opacity: .5; }
.sv-nota { margin: 0; color: #A8B0C2; font-size: 12px; }
.sv-cabecalhos { display: flex; flex-direction: column; gap: 4px; }
.sv-cab { display: flex; gap: 4px; align-items: center; }
.sv-cab input { flex: 1; min-width: 0; }
.sv-cab button, .sv-colecao li > button:last-child { border: 0; background: none; color: #A8B0C2; cursor: pointer; padding: 4px; }
.sv-colecao { display: flex; flex-direction: column; gap: 6px; }
.sv-salvar { display: flex; gap: 4px; }
.sv-salvar input { flex: 1; min-width: 0; }
.sv-salvar button, .sv-rodar { border: 0; border-radius: 4px; padding: 6px 10px; background: #2A2F3A; color: #FFFFFF;
  font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
.sv-rodar { background: #2E7D32; align-self: flex-start; }
.sv-colecao ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.sv-colecao li { display: flex; align-items: center; }
.sv-item { flex: 1; text-align: left; border: 0; background: #0F1217; color: #D7DCE6; padding: 5px 7px; border-radius: 4px; cursor: pointer; }
.sv-m { font-weight: 700; font-family: ui-monospace, monospace; }
.sv-rodada { list-style: none; margin: 0; padding: 6px; background: #0F1217; border-radius: 4px; font-family: ui-monospace, monospace; }
.sv-resposta { flex: 1; min-height: 160px; display: flex; flex-direction: column; gap: 5px; border-top: 1px solid #343A46; padding-top: 6px; }
.sv-status { display: flex; gap: 12px; align-items: baseline; }
.sv-status span { color: #A8B0C2; }
.sv-falha { margin: 0; color: #F2A099; font-family: ui-monospace, monospace; }
.sv-corpo-resp { margin: 0; flex: 1; min-height: 80px; overflow: auto; padding: 6px; background: #0F1217; border-radius: 4px;
  font-family: ui-monospace, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
.sv-tab-cab { border-collapse: collapse; font-family: ui-monospace, monospace; font-size: 11px; }
.sv-tab-cab th { text-align: left; padding: 2px 8px 2px 0; color: #A8B0C2; font-weight: 400; white-space: nowrap; vertical-align: top; }
.sv-tab-cab td { padding: 2px 0; word-break: break-all; }
`;
