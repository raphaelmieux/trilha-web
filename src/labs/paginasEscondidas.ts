import { useCallback, useEffect, useRef } from 'react';
import { FONTE_DA_PAGINA, ehDaPagina, type MensagemDaPagina, type Passo, type ResultadoDoCenario } from './paginaViva';
import { respostaDaBrasilApi } from './brasilApiGuardada';

/**
 * As páginas escondidas da conferência: cada cenário roda numa página montada
 * de novo, fora da vista, e devolve o que leu.
 *
 * Moravam dentro do laboratório de DOM da CC-FE004 e saíram quando o
 * construtor visual da AP064 precisou conferir a página que ele exporta com os
 * mesmos cenários da página escrita à mão. Duas cópias divergiriam no primeiro
 * ajuste — no prazo, na resposta guardada, no sandbox —, e a mesma página
 * passaria numa tela e reprovaria na outra.
 *
 * Elas não abrem `alert`: sem `allow-modals` ele volta na hora, em vez de
 * parar a conferência com uma caixa na frente de quem estuda. O bastidor anota
 * o texto, e é ele que as tarefas leem.
 */

const SANDBOX_DA_CONFERENCIA = 'allow-scripts allow-forms';

export const naoRespondeu = (): ResultadoDoCenario => ({
  leituras: {}, falhas: ['A página não respondeu — um laço que não termina segura a página inteira.'],
  recarregou: false, erros: [{ nivel: 'error', texto: 'A página não respondeu a tempo.', erro: true }],
  console: [], requisicoes: [], paradas: [], alertas: [],
});

/** Responde ao pedido de uma página com a resposta guardada da BrasilAPI. */
export const responderPedido = (alvo: MessageEventSource | null, id: number, url: string) => {
  (alvo as Window | null)?.postMessage({ fonte: FONTE_DA_PAGINA, tipo: 'resposta', id, resposta: respostaDaBrasilApi(url) }, '*');
};

/**
 * O executor das páginas escondidas, e a caixa onde elas moram.
 *
 * A caixa é um `<div>` que quem usa põe na tela, com a classe que a esconde;
 * cada página escondida ouve só o que vem dela mesma.
 */
export function usePaginasEscondidas() {
  const caixa = useRef<HTMLDivElement>(null);
  const escondidas = useRef(new Map<MessageEventSource, (m: MensagemDaPagina) => void>());

  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (!ehDaPagina(e.data) || !e.source) return;
      const escondida = escondidas.current.get(e.source);
      if (!escondida) return;
      const m = e.data as MensagemDaPagina;
      if (m.tipo === 'pedido') { responderPedido(e.source, m.id, m.url); return; }
      escondida(m);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);

  const rodar = useCallback((html: string, passos: Passo[]) => new Promise<ResultadoDoCenario>(resolve => {
    const lugar = caixa.current;
    if (!lugar) { resolve(naoRespondeu()); return; }
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', SANDBOX_DA_CONFERENCIA);
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('title', 'Conferência');
    f.tabIndex = -1;
    lugar.appendChild(f);
    const janela = f.contentWindow;
    let acabou = false;
    const fim = (r: ResultadoDoCenario) => {
      if (acabou) return;
      acabou = true;
      clearTimeout(prazo);
      if (janela) escondidas.current.delete(janela);
      f.remove();
      resolve(r);
    };
    const prazo = setTimeout(() => fim(naoRespondeu()), 10000);
    if (!janela) { fim(naoRespondeu()); return; }
    escondidas.current.set(janela, m => {
      if (m.tipo === 'pronta') janela.postMessage({ fonte: FONTE_DA_PAGINA, tipo: 'cenario', passos, vez: 1 }, '*');
      else if (m.tipo === 'resultado') fim(m.resultado);
    });
    f.srcdoc = html;
  }), []);

  return { caixa, rodar };
}

/** A folha que esconde a caixa: fora da tela, mas com tamanho, para o layout das páginas valer. */
export const CSS_DAS_ESCONDIDAS = `
.paginas-escondidas { position: fixed; left: -10000px; top: 0; width: 1024px; height: 768px; overflow: hidden; pointer-events: none; }
.paginas-escondidas iframe { width: 1024px; height: 768px; border: 0; }
`;
