import { useLocation } from 'react-router-dom';
import { useAoTopo } from '../hooks/useAoTopo';

/**
 * Toda tela abre no começo dela.
 *
 * ── O defeito ────────────────────────────────────────────────────────────
 * Num aplicativo de uma página só, trocar de rota **não** mexe na rolagem: o
 * navegador guarda o ponto em que a pessoa estava e a tela nova nasce ali. Quem
 * rolasse o painel até as certificações e abrisse uma trilha chegava na trilha
 * já rolada — com o emblema, o nome e o progresso acima da dobra, e o meio da
 * página como primeira coisa a aparecer. O `react-router` não faz isso sozinho,
 * e o `HashRouter` menos ainda: `ScrollRestoration` só existe nos roteadores de
 * dados (`createBrowserRouter`), que não é o daqui.
 *
 * Nada estoura, e é por isso que durou: a tela abre inteira, certa e no lugar
 * errado. O desbravador conclui que a trilha começa no meio, ou que falta
 * conteúdo em cima — e "ordem correta das coisas" é exatamente o que uma página
 * aberta pela metade desfaz.
 *
 * ── Por que mora no `App`, e não em cada página ──────────────────────────
 * É a decisão do `CodigoFonte`, pelo mesmo motivo escrito lá: página que
 * esquecesse seria página servida aberta no meio, e a falta não aparece em
 * lugar nenhum — só quem vem rolado a vê. E já havia começado a acontecer: a
 * `LessonPage` tinha a conta dela sozinha (no "refazer", que é outra coisa e
 * continua lá) e as outras doze telas não tinham nenhuma.
 */
export default function AoTopoAoNavegar() {
  /*
    Só o caminho, e não a busca. Mudar um filtro ou uma aba pela query não é
    trocar de página, e jogar a pessoa para o topo a cada ajuste faria ela
    perder o lugar em que estava lendo — é o contrário do conserto.

    A tela que troca de conteúdo sem trocar de caminho — a lição da vereda,
    que abre por estado — chama `useAoTopo` ela mesma, com a chave do que
    está aberto. Os três detalhes que erram calado moram lá.
  */
  const { pathname } = useLocation();
  useAoTopo(pathname);
  return null;
}
