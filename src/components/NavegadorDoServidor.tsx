import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, RotateCw } from 'lucide-react';
import {
  ORIGEM_DO_SITE, ehMensagemDoSite, enderecoDigitado, folhasPedidas, paginaComBastidor, pedidoDoFormulario,
  pedidoGet, proximoPasso, resolverEndereco, telaDaResposta, type Tela,
} from '../labs/navegadorDoServidor';
import type { PedidoHttp, RespostaHttp } from '../labs/servidorSimulado';
import type { FalhaDoPedido } from '../labs/nodeSimulado';
import { useMontado } from '../hooks/useMontado';

/**
 * O navegador do laboratório de servidor: a barra com o endereço, voltar,
 * avançar e recarregar, e a página que o servidor devolveu.
 *
 * É onde a página dinâmica se usa como um visitante usaria — clica no link,
 * preenche o formulário, envia, e lê o que voltou. O cliente de testes
 * mostra o pedido cru; o navegador mostra a página. Os dois mandam pelo
 * mesmo `enviar` da tela, e por isso cada pedido daqui fica registrado com
 * as fontes do servidor que respondeu, como os do cliente.
 *
 * Voltar e avançar mostram a página guardada, sem pedir de novo, e
 * recarregar pede de novo com GET: recarregar a resposta de um POST não
 * reenvia o formulário, que é o que o "postar e redirecionar" ensina a não
 * precisar.
 */

export const CSS_DO_NAVEGADOR_DO_SERVIDOR = `
.ns-janela { display: flex; flex-direction: column; height: 100%; min-height: 0; background: #FFFFFF; color: #202124; }
.ns-barra { display: flex; align-items: center; gap: 4px; padding: 6px 8px; background: #F1F3F4; border-bottom: 1px solid #DADCE0; }
.ns-botao { background: none; border: 0; border-radius: 50%; width: 28px; height: 28px; display: grid; place-items: center; color: #3C4043; cursor: pointer; }
.ns-botao:hover:not(:disabled) { background: #E2E4E7; }
.ns-botao:disabled { color: #A8ABAF; cursor: default; }
.ns-endereco { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; background: #FFFFFF; border-radius: 16px; padding: 4px 12px; border: 1px solid transparent; }
.ns-endereco:focus-within { border-color: #1A73E8; }
.ns-endereco input { flex: 1; min-width: 0; border: 0; outline: none; font: 13px system-ui, sans-serif; color: #202124; background: transparent; }
.ns-cadeado { color: #5F6368; flex-shrink: 0; }
.ns-conteudo { flex: 1; min-height: 0; position: relative; }
.ns-conteudo iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: #FFFFFF; }
.ns-texto { margin: 0; padding: 12px; font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; font-size: 13px; white-space: pre-wrap; overflow: auto; height: 100%; color: #202124; }
.ns-aviso { padding: 48px 24px; max-width: 560px; margin: 0 auto; color: #3C4043; font: 14px/1.5 system-ui, sans-serif; }
.ns-aviso h2 { color: #202124; font-size: 22px; font-weight: 500; margin: 0 0 12px; }
.ns-aviso p { margin: 0 0 8px; }
.ns-codigo-do-erro { color: #5F6368; font-size: 12px; margin-top: 16px; }
.ns-carregando { position: absolute; top: 0; left: 0; height: 2px; width: 40%; background: #1A73E8; animation: ns-andar 1s linear infinite; }
@keyframes ns-andar { from { left: -40%; } to { left: 100%; } }
@media (prefers-reduced-motion: reduce) { .ns-carregando { animation: none; width: 100%; } }
`;

export default function NavegadorDoServidor({ enviar, aoAvisar }: {
  /** Manda o pedido ao servidor de pé, como a tela o faz para o cliente de testes. */
  enviar: (p: PedidoHttp) => Promise<RespostaHttp | FalhaDoPedido>;
  aoAvisar?: (texto: string) => void;
}) {
  const montado = useMontado();
  /* A lista e a posição mudam juntas, num estado só: duas navegações seguidas não podem ler uma posição velha. */
  const [nav, setNav] = useState<{ lista: Tela[]; i: number }>({ lista: [], i: -1 });
  const historico = nav.lista;
  const indice = nav.i;
  const [barra, setBarra] = useState(`${ORIGEM_DO_SITE}/`);
  const [carregando, setCarregando] = useState(false);
  const moldura = useRef<HTMLIFrameElement>(null);
  const tela = indice >= 0 ? historico[indice] : null;
  const caminhoAtual = tela && 'caminho' in tela ? tela.caminho : '/';

  const enderecoDaTela = (t: Tela) => (t.tipo === 'fora' ? t.endereco : `${ORIGEM_DO_SITE}${t.caminho}`);
  const mostrar = (t: Tela) => {
    setNav(n => ({ lista: [...n.lista.slice(0, n.i + 1), t], i: n.i + 1 }));
    setBarra(enderecoDaTela(t));
  };
  const andar = (passo: number) => {
    const i = indice + passo;
    if (i < 0 || i >= historico.length) return;
    setNav(n => ({ ...n, i }));
    setBarra(enderecoDaTela(historico[i]));
  };

  /** Manda o pedido, segue os redirecionamentos, busca as folhas do site, e mostra. */
  const navegar = async (primeiro: PedidoHttp) => {
    setCarregando(true);
    let p = primeiro;
    let r = await enviar(p);
    for (let i = 0; i < 10 && !('falha' in r); i++) {
      const prox = proximoPasso(r, p);
      if (!prox) break;
      p = prox;
      r = await enviar(p);
    }
    let t = telaDaResposta(r, p.caminho);
    if (t.tipo === 'pagina') {
      const folhas: Record<string, string> = {};
      for (const c of folhasPedidas(t.html, t.caminho)) {
        const f = await enviar(pedidoGet(c));
        if (!('falha' in f) && f.status < 400) folhas[c] = f.corpo;
      }
      t = { ...t, html: paginaComBastidor(t.html, folhas, t.caminho) };
    }
    if (!montado.current) return;
    setCarregando(false);
    mostrar(t);
  };

  /* O bastidor da página conta o clique e o envio; só vale o que veio da moldura. */
  useEffect(() => {
    const ouvir = (ev: MessageEvent) => {
      if (!moldura.current || ev.source !== moldura.current.contentWindow || !ehMensagemDoSite(ev.data)) return;
      const m = ev.data;
      if (m.tipo === 'fora') { mostrar({ tipo: 'fora', endereco: m.endereco }); return; }
      if (m.tipo === 'ir') {
        const alvo = resolverEndereco(m.endereco, caminhoAtual);
        if (alvo === null) mostrar({ tipo: 'fora', endereco: m.endereco });
        else void navegar(pedidoGet(alvo));
        return;
      }
      const pedido = pedidoDoFormulario(m.metodo, m.endereco, m.pares, caminhoAtual);
      if (!pedido) { mostrar({ tipo: 'fora', endereco: m.endereco }); return; }
      void navegar(pedido);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  });

  const irPelaBarra = () => {
    const alvo = enderecoDigitado(barra);
    if (alvo === null) {
      aoAvisar?.('Este navegador só abre o site do servidor do laboratório, em localhost:3000.');
      mostrar({ tipo: 'fora', endereco: barra.trim() });
      return;
    }
    void navegar(pedidoGet(alvo));
  };

  return (
    <div className="ns-janela">
      <style>{CSS_DO_NAVEGADOR_DO_SERVIDOR}</style>
      <div className="ns-barra">
        <button className="ns-botao" aria-label="Voltar" title="Voltar" disabled={indice <= 0}
          onClick={() => andar(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button className="ns-botao" aria-label="Avançar" title="Avançar" disabled={indice >= historico.length - 1}
          onClick={() => andar(1)}>
          <ArrowRight className="w-4 h-4" />
        </button>
        <button className="ns-botao" aria-label="Recarregar" title="Recarregar" disabled={carregando}
          onClick={() => { void navegar(pedidoGet(caminhoAtual)); }}>
          <RotateCw className="w-4 h-4" />
        </button>
        <form className="ns-endereco" onSubmit={e => { e.preventDefault(); irPelaBarra(); }}>
          <Lock className="w-3.5 h-3.5 ns-cadeado" aria-hidden />
          <input aria-label="Endereço" value={barra} onChange={e => setBarra(e.target.value)} spellCheck={false} />
        </form>
      </div>
      <div className="ns-conteudo">
        {carregando && <div className="ns-carregando" aria-hidden />}
        {!tela && (
          <div className="ns-aviso">
            <h2>Nova guia</h2>
            <p>Suba o servidor no terminal, e escreva o endereço do site na barra: {ORIGEM_DO_SITE}/</p>
          </div>
        )}
        {tela?.tipo === 'pagina' && (
          <iframe ref={moldura} title={tela.titulo || 'A página do site'} srcDoc={tela.html}
            sandbox="allow-scripts allow-forms allow-modals" />
        )}
        {tela?.tipo === 'texto' && <pre className="ns-texto">{tela.texto}</pre>}
        {tela?.tipo === 'recusado' && (
          <div className="ns-aviso" role="alert">
            <h2>Não é possível acessar esse site</h2>
            <p>A conexão com <strong>localhost</strong> foi recusada.</p>
            <p>Ninguém está ouvindo na porta 3000: suba o servidor no terminal, com npm start, e recarregue.</p>
            <p className="ns-codigo-do-erro">ERR_CONNECTION_REFUSED</p>
          </div>
        )}
        {tela?.tipo === 'vazio' && (
          <div className="ns-aviso" role="alert">
            <h2>Esta página não está funcionando</h2>
            <p><strong>localhost</strong> não enviou nenhum dado.</p>
            <p>O servidor recebeu o pedido e não respondeu, ou caiu: o terminal diz qual dos dois.</p>
            <p className="ns-codigo-do-erro">ERR_EMPTY_RESPONSE</p>
          </div>
        )}
        {tela?.tipo === 'fora' && (
          <div className="ns-aviso" role="alert">
            <h2>Sem internet neste laboratório</h2>
            <p>O navegador daqui só abre o site do seu servidor, em {ORIGEM_DO_SITE}.</p>
            <p className="ns-codigo-do-erro">{tela.endereco}</p>
          </div>
        )}
      </div>
    </div>
  );
}
