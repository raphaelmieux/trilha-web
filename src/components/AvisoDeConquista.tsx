import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import BadgeIcon from './ui/BadgeIcon';
import { ouvirConquistas, type InsigniaConquistada } from '../lib/conquista';
import { explicacaoEmUmaLinha } from '../lib/explicacaoDaInsignia';

/*
 * O aviso de conquista, no momento em que ela acontece.
 *
 * ── Por que ele existe ───────────────────────────────────────────────────
 * A insígnia era gravada e o assunto morria ali: quem ganhava só descobria
 * navegando até a estante, dias depois, sem nada ligando o prêmio ao que
 * tinha acabado de fazer para merecê-lo. Recompensa que chega desligada do
 * feito não recompensa o feito — e a que chega no segundo seguinte é o que
 * faz o videogame funcionar há vinte anos.
 *
 * ── Por que no alto e no meio ────────────────────────────────────────────
 * É onde o Xbox põe a dele, e é a escolha certa aqui pelo mesmo motivo que
 * lá: o canto inferior é de quem está trabalhando — no celular é o polegar,
 * e nos laboratórios é onde a moldura põe as tarefas e o botão de concluir.
 * O alto está livre em toda tela da plataforma, e o meio é para onde o olho
 * já volta.
 *
 * ── Abaixo do menu, e não em cima dele ───────────────────────────────────
 * "O alto" é o alto do conteúdo, e não o da janela. Preso em `top: 0`, o aviso
 * caía em cima da barra de navegação, que também é fixa no alto — e com três
 * insígnias em fila são quase quinze segundos sem poder clicar em Trilhas nem
 * no próprio nome. Ele mede a barra e pousa logo abaixo dela; a medida é a da
 * barra de verdade, e não um número escrito aqui: altura escrita à mão
 * envelhece no primeiro ajuste de espaçamento, sem nada avisar.
 *
 * ── No laboratório em tela cheia, embaixo ────────────────────────────────
 * Lá o alto é a barra de título e a faixa de opções do programa imitado, que a
 * moldura não deixa ninguém cobrir: são a matéria. O pé é da plataforma — a
 * cápsula, a bolha de tarefas, o aviso de tela pequena —, e é ali que o aviso
 * mora, empilhado **logo acima** das peças da moldura, e não em cima delas: o
 * botão de entregar e o caminho de volta continuam onde estavam. Centrado na
 * coluna do programa, e não na janela, para não cair sobre o painel de
 * tarefas. A moldura marca as peças (`data-plataforma-no-pe`) e a coluna
 * (`data-programa-da-moldura`), e o aviso as mede: a bolha cresce ao abrir, e
 * número escrito aqui erraria na primeira.

 * ── Três elementos, e nada mais ──────────────────────────────────────────
 * Desenho, título, explicação. Sem botão de fechar, sem link, sem contagem:
 * ele sai sozinho. Aviso que pede uma ação vira tarefa, e uma tarefa em cima
 * de quem acabou de concluir outra é o contrário de uma comemoração.
 *
 * ── Uma de cada vez, em fila ─────────────────────────────────────────────
 * Três insígnias caem juntas com frequência — fechar um módulo pode fechar o
 * degrau de requisitos, o de lições e o de ofensiva no mesmo instante. Três
 * avisos empilhados viram um bloco de texto que ninguém lê; três em sequência
 * são três comemorações. A fila é o que transforma um no outro.
 */

/** Quanto cada aviso fica na tela, e quanto dura a entrada e a saída. */
const NA_TELA_MS = 4600;
const ANIMACAO_MS = 420;

/*
  A animação mora aqui, e não no index.css.

  São duas regras que só este componente usa, e pô-las na folha global faria
  duas telas para procurar quando alguém mexer numa delas. `prefers-reduced-
  motion` não é enfeite: quem pede menos movimento continua recebendo o aviso,
  parado — some a entrada deslizante, fica a conquista.
*/
const CSS = `
.conquista-palco {
  position: fixed; top: 0; left: 0; right: 0; z-index: 9999;
  display: flex; justify-content: center;
  padding: 12px 16px; pointer-events: none;
}
.conquista {
  display: flex; align-items: center; gap: 14px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 12px 18px 12px 14px;
  border-radius: 999px;
  background: #16161A;
  border: 1px solid rgba(255,255,255,0.14);
  box-shadow: 0 10px 34px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.4);
  animation: conquista-entra ${ANIMACAO_MS}ms cubic-bezier(.16,1,.3,1);
}
.conquista-saindo { animation: conquista-sai ${ANIMACAO_MS}ms ease-in forwards; }
.conquista-texto { min-width: 0; }
.conquista-titulo {
  font-weight: 700; font-size: 14px; line-height: 1.2; color: #FFFFFF;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.conquista-explica {
  font-size: 11.5px; line-height: 1.35; color: #B9B9C2; margin-top: 2px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden;
}
.conquista-palco-embaixo .conquista { animation-name: conquista-sobe; }
.conquista-palco-embaixo .conquista-saindo { animation-name: conquista-desce; }
@keyframes conquista-entra {
  from { opacity: 0; transform: translateY(-22px) scale(.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes conquista-sai {
  from { opacity: 1; transform: translateY(0) scale(1); }
  to   { opacity: 0; transform: translateY(-16px) scale(.97); }
}
@keyframes conquista-sobe {
  from { opacity: 0; transform: translateY(22px) scale(.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes conquista-desce {
  from { opacity: 1; transform: translateY(0) scale(1); }
  to   { opacity: 0; transform: translateY(16px) scale(.97); }
}
@media (prefers-reduced-motion: reduce) {
  .conquista, .conquista-saindo,
  .conquista-palco-embaixo .conquista, .conquista-palco-embaixo .conquista-saindo { animation: none; }
}
`;

/** Onde o palco do aviso fica: abaixo do menu, ou acima do pé da moldura. */
type Posicao =
  | { onde: 'alto'; topo: number }
  | { onde: 'pe'; base: number; esquerda: number; direita: number };

const visivel = (r: DOMRect) => r.width > 0 && r.height > 0;

/**
 * Onde o aviso pousa agora, medido do que está na tela.
 *
 * Com um laboratório em tela cheia aberto, acima das peças que a plataforma
 * põe no pé dele e sobre a coluna do programa; fora dele, logo abaixo da barra
 * de navegação. Sem nenhuma das duas — nos testes, ou com a barra escondida —,
 * no alto da janela.
 */
function posicaoDoAviso(): Posicao {
  const moldura = document.querySelector('[data-moldura-do-laboratorio]');
  if (moldura) {
    const pecas = [...moldura.querySelectorAll('[data-plataforma-no-pe]')]
      .map(p => p.getBoundingClientRect()).filter(visivel);
    const alturaDaJanela = window.innerHeight;
    /* Sem peça à vista o aviso fica no pé assim mesmo: subir para o alto o
       poria em cima da faixa de opções. */
    const teto = pecas.length ? Math.min(...pecas.map(r => r.top)) : alturaDaJanela;
    const coluna = moldura.querySelector('[data-programa-da-moldura]')?.getBoundingClientRect();
    const larguraDaJanela = window.innerWidth;
    return {
      onde: 'pe',
      base: Math.max(0, Math.round(alturaDaJanela - teto)),
      esquerda: coluna && visivel(coluna) ? Math.max(0, Math.round(coluna.left)) : 0,
      direita: coluna && visivel(coluna) ? Math.max(0, Math.round(larguraDaJanela - coluna.right)) : 0,
    };
  }
  const faixa = document.querySelector('nav.app-nav');
  return { onde: 'alto', topo: faixa ? Math.max(0, Math.round(faixa.getBoundingClientRect().bottom)) : 0 };
}

const mesmaPosicao = (a: Posicao, b: Posicao) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Acompanha a posição enquanto o aviso está na tela.
 *
 * `useLayoutEffect` para medir antes de pintar: com o efeito comum, o primeiro
 * quadro sairia no alto, por cima do menu, e saltaria em seguida.
 *
 * Mede de novo quando qualquer coisa na página muda, e não só a barra: o menu
 * do celular abre, a bolha de tarefas cresce, o laboratório que acabou de ser
 * vencido dá lugar à tela da trilha — tudo no meio dos cinco segundos em que o
 * aviso está de pé. A medida custa um `querySelector` e uns retângulos, uma
 * vez por quadro no máximo, e só enquanto há aviso.
 */
function usePosicaoDoAviso(ativo: boolean): Posicao {
  const [posicao, setPosicao] = useState<Posicao>({ onde: 'alto', topo: 0 });
  useLayoutEffect(() => {
    if (!ativo) return;
    const medir = () => setPosicao(antes => {
      const agora = posicaoDoAviso();
      return mesmaPosicao(antes, agora) ? antes : agora;
    });
    medir();
    let quadro = 0;
    const remedir = () => {
      if (quadro) return;
      quadro = window.requestAnimationFrame(() => { quadro = 0; medir(); });
    };
    const observador = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(remedir) : null;
    observador?.observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'],
    });
    window.addEventListener('resize', medir);
    return () => {
      observador?.disconnect();
      if (quadro) window.cancelAnimationFrame(quadro);
      window.removeEventListener('resize', medir);
    };
  }, [ativo]);
  return posicao;
}

/**
 * Escuta as conquistas e mostra uma de cada vez, no alto da tela — ou no pé
 * do laboratório em tela cheia.
 *
 * Monta uma vez só, em `App`: ele não pertence a nenhuma tela, porque a
 * conquista pode cair em qualquer uma — num laboratório, numa lição, na prova.
 */
export default function AvisoDeConquista() {
  const [fila, setFila] = useState<InsigniaConquistada[]>([]);
  const [saindo, setSaindo] = useState(false);
  const atual = fila[0];
  /* Guarda o código do que está na tela para o efeito abaixo não reiniciar o
     relógio a cada re-render da fila — só quando o aviso de fato troca. */
  const codigoAtual = atual?.code;
  const posicao = usePosicaoDoAviso(Boolean(atual));

  useEffect(() => ouvirConquistas(novas => {
    setFila(f => {
      /* A mesma insígnia não entra duas vezes na fila. `evaluateBadges` é
         chamada de dois lugares por ação, e as duas podem conceder no mesmo
         instante em condições de corrida — o banco tem UNIQUE para isso, mas
         a tela não tem, e o aviso repetido seria a única marca disso. */
      const naFila = new Set(f.map(i => i.code));
      return [...f, ...novas.filter(i => !naFila.has(i.code))];
    });
  }), []);

  /* O relógio de cada aviso: fica, sai, e o próximo entra. */
  const saida = useRef<number>();
  useEffect(() => {
    if (!codigoAtual) return;
    setSaindo(false);
    const some = window.setTimeout(() => setSaindo(true), NA_TELA_MS);
    saida.current = window.setTimeout(() => {
      setFila(f => f.slice(1));
      setSaindo(false);
    }, NA_TELA_MS + ANIMACAO_MS);
    return () => {
      window.clearTimeout(some);
      window.clearTimeout(saida.current);
    };
  }, [codigoAtual]);

  if (!atual) return null;

  return (
    <>
      <style>{CSS}</style>
      {/*
        `role="status"` e não `alert`: a conquista é boa notícia, não urgência,
        e `alert` interrompe o leitor de tela no meio da frase de quem está
        lendo a questão seguinte. `polite` espera a pausa.
      */}
      <div className={`conquista-palco no-print${posicao.onde === 'pe' ? ' conquista-palco-embaixo' : ''}`}
        role="status" aria-live="polite"
        style={posicao.onde === 'pe'
          ? { top: 'auto', bottom: posicao.base, left: posicao.esquerda, right: posicao.direita }
          : { top: posicao.topo }}>
        <div className={`conquista${saindo ? ' conquista-saindo' : ''}`}>
          <BadgeIcon badge={atual} size="md" rotulo={`Insígnia conquistada: ${atual.name}`} />
          <div className="conquista-texto">
            <p className="conquista-titulo">{atual.name}</p>
            <p className="conquista-explica">{explicacaoEmUmaLinha(atual)}</p>
          </div>
        </div>
      </div>
    </>
  );
}
