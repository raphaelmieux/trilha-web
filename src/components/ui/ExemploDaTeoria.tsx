import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { realcarLinhas, realcarLinhasCss, realcarLinhasCsharp, realcarLinhasDart, realcarLinhasJava, realcarLinhasC, realcarLinhasCpp, realcarLinhasGo, realcarLinhasKotlin, realcarLinhasRust, realcarLinhasBash, realcarLinhasJavascript, realcarLinhasPython, realcarLinhasR, realcarLinhasSql, realcarLinhasSwift, realcarLinhasTypescript } from '../../labs/realce';
import { lerResultado } from '../../labs/sqlite';
import { CORES_DO_REALCE } from '../../labs/ide';
import { lerExemploDeBlocos, COR_DA_CATEGORIA } from '../../labs/blocosDoScratch';
import { TextoDeBloco } from './BandeiraVerde';
import type { TopicoDeVereda } from '../../curriculum/veredas';
import { PassoAPasso } from './PassoAPasso';

const ExemploDeFlutter = lazy(() => import('./ExemploDeFlutter'));
const ExemploDeAndroid = lazy(() => import('./ExemploDeAndroid'));
const ExemploDeSwiftUI = lazy(() => import('./ExemploDeSwiftUI'));
import { arquivosDoExemplo, ehDaPagina, montarPagina, FONTE_DA_PAGINA, type EntradaDoConsole, type MensagemDaPagina } from '../../labs/paginaViva';
import { respostaDaBrasilApi } from '../../labs/brasilApiGuardada';

/**
 * O exemplo de um tópico de teoria, desenhado do jeito que o assunto pede.
 *
 * ── O que estava errado ──────────────────────────────────────────────────
 * Havia um desenho só, e ele era o do W3Schools: "você escreve" à esquerda, "o
 * navegador mostra" à direita. Serve ao HTML, que foi onde a vereda nasceu, e
 * não serve a mais nada — e mesmo assim era aplicado a tudo.
 *
 * Na CC001 nenhum exemplo é HTML: uns são algoritmos em português, outros são
 * pilhas de blocos do Scratch. O realce de HTML não achava tag nenhuma e não
 * pintava nada, e o quadro do navegador exibia o texto do algoritmo como
 * parágrafo. Na CC-FE002 os exemplos são regras de CSS, e o quadro do navegador
 * mostrava a regra escrita na tela, porque uma folha de estilo posta dentro do
 * `<body>` é só texto.
 *
 * ── O que decide o desenho ───────────────────────────────────────────────
 * O tópico diz. Não se adivinha pelo conteúdo: adivinhar erraria justamente nos
 * casos mistos — um exemplo da CC-FE002 que mostra o `<link>` do HTML, um da
 * CC001 que compara texto e blocos na mesma caixa. Quem escreveu a lição sabe o
 * que está mostrando, e `exemploComo` é onde isso fica dito.
 */

const CSS_EXEMPLO = `
  .ex-dupla { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
  .ex-caixa { border: 1px solid var(--color-border); border-radius: 8px; overflow: hidden; }
  .ex-caixa-topo {
    padding: 5px 10px; background: var(--color-bg-hover); font-size: 11px;
    letter-spacing: .06em; text-transform: uppercase; color: var(--color-text-dim);
  }
  /* O bloco de código guarda a paleta do editor mesmo aqui, na tela clara da
     plataforma: o exemplo tem de ter as cores que a pessoa vai ver ao digitar
     a mesma coisa lá. */
  .ex-codigo {
    margin: 0; padding: 10px 12px; overflow-x: auto; background: #1E1E1E; color: #D4D4D4;
    font-family: 'Cascadia Code', Consolas, 'Courier New', monospace;
    font-size: 12.5px; line-height: 19px; white-space: pre;
  }
  /* As mesmas do editor, e não uma cópia: o realce saía todo cinza aqui porque
     as classes existiam e nenhuma regra as pintava. */
  ${CORES_DO_REALCE}
  .ex-caixa iframe { display: block; width: 100%; height: 180px; border: none; background: #FFFFFF; }

  /* ── Os blocos do Scratch ──────────────────────────────────────────────
     Fundo claro e cinza, como a área de scripts do Scratch: os blocos são
     coloridos e saturados, e sobre fundo escuro eles perdem justamente o que
     os distingue uns dos outros. */
  /* Cor dita à mão, e não pelo tema: a plataforma é escura e pinta o texto de
     quase branco, o que some sobre este fundo claro. É a regra que já valeu
     para os painéis brancos dos laboratórios. */
  /* Bloco do Scratch não quebra o próprio rótulo: ele fica comprido e o painel
     rola de lado. Quebrar o texto do bloco inventa uma forma que não existe na
     tela que o desbravador vai abrir. */
  .ex-palco { padding: 12px 14px; background: #F9F9F9; display: flex; flex-direction: column;
    gap: 3px; overflow-x: auto; align-items: flex-start; }
  /* inline-block, e não inline-flex: dentro de uma fila flex cada pedaço do
     rótulo vira um item, e "quando", a bandeira e "for clicado" quebravam em
     linhas diferentes. Em fluxo normal o texto volta a ser texto, e a bandeira
     se alinha como qualquer figura no meio de uma frase. */
  .ex-bloco {
    display: inline-block; align-self: flex-start; white-space: nowrap;
    padding: 6px 12px; border-radius: 4px; color: #FFFFFF;
    font-family: 'Segoe UI', system-ui, Roboto, sans-serif;
    font-size: 12.5px; font-weight: 600; line-height: 1.3;
    box-shadow: 0 1px 0 rgba(0,0,0,.18); max-width: 100%;
  }
  /* O chapéu do Scratch é redondo em cima e reto embaixo — é a forma que diz
     "aqui começa", e é por ela que se reconhece o topo de uma pilha. */
  .ex-bloco.chapeu { border-radius: 14px 14px 4px 4px; padding-top: 9px; }
  .ex-texto {
    font-family: 'Segoe UI', system-ui, Roboto, sans-serif; font-size: 12.5px;
    color: #5A5A5A; padding: 2px 0;
  }
  /* O painel de saída, com as cores do painel de saída do laboratório: o que a
     pessoa vê aqui é o que ela vai ver lá.

     Sem ligadura, como todo terminal: o código ao lado desenha os dois sinais
     de maior ou igual como um só, e aqui o mesmo texto impresso aparece com as
     duas teclas. A lição de ligaduras da CC002 mostra justamente essa
     diferença entre as duas caixas. */
  .ex-saida {
    margin: 0; padding: 10px 12px; min-height: 60px; overflow: auto;
    background: #10141C; color: #D7DCE6;
    font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none;
    font-size: 12.5px; line-height: 19px; white-space: pre-wrap;
  }
  /* A página que o componente de React desenha: papel branco, como a prévia
     do laboratório, uma linha por elemento da tela. */
  .ex-pagina-react { padding: 10px 14px; min-height: 60px; background: #FFFFFF; color: #1F2A24;
    font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.5; }
  .ex-pagina-react p { margin: 0 0 4px; }
  /* A tabela do resultado de SQL, com as cores da grade do editor de banco. */
  .ex-grade-rolo { overflow-x: auto; background: #181818; padding: 6px; }
  .ex-grade { border-collapse: collapse; font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-variant-ligatures: none; font-size: 12px; }
  .ex-grade th { background: #2D2D2D; color: #E0E0E0; text-align: left; font-weight: 600; padding: 3px 9px;
    border: 1px solid #3A3A3A; white-space: nowrap; }
  .ex-grade td { padding: 3px 9px; border: 1px solid #2E2E2E; color: #D4D4D4; white-space: nowrap; }
  .ex-grade .ex-nulo { font-style: italic; color: #9A9A9A; }
  .ex-erro { color: #F6B0A4; min-height: 0; }
  /* O exemplo em texto puro: papel claro, tinta escura, e nada de tema. */
  .ex-codigo.claro { background: #F9F9F9; color: #1B1B1B; }
  .ex-vazia { height: 8px; }

  /* ── O mesmo exemplo em duas telas ─────────────────────────────────────
     Consulta de mídia não se vê num quadro só: um quadro de largura fixa
     mostra um estado, e quem lê conclui que a regra vale sempre — que é o
     contrário do que a lição diz. Por isso estes tópicos desenham o mesmo CSS
     e a mesma marcação em duas larguras.

     Empilhadas, e não lado a lado: uma tela de 680px ao lado de uma de 340px
     pede mais de mil pixels, que a coluna da lição não tem em computador
     nenhum. Lado a lado elas caberiam só encolhendo as duas. */
  .ex-telas { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; margin-top: 12px; }
  .ex-telas > .ex-caixa { max-width: 100%; }
  /* A moldura recorta o que a escala deixou de fora — a caixa tem o tamanho já
     reduzido, e o iframe continua com a largura declarada por baixo. */
  .ex-moldura { overflow: hidden; }
  .ex-moldura iframe { transform-origin: top left; }

  @media (max-width: 720px) { .ex-dupla { grid-template-columns: 1fr; } }
`;

/** A pilha de blocos, com a cor da categoria e o recuo do aninhamento. */
function Blocos({ exemplo }: { exemplo: string }) {
  return (
    <div className="ex-palco">
      {lerExemploDeBlocos(exemplo).map((linha, i) => {
        if (linha.tipo === 'vazia') return <div key={i} className="ex-vazia" />;
        if (linha.tipo === 'texto') return <p key={i} className="ex-texto">{linha.texto}</p>;
        return (
          <span key={i}
            className={`ex-bloco${linha.chapeu ? ' chapeu' : ''}`}
            style={{
              background: COR_DA_CATEGORIA[linha.categoria],
              /* O recuo é o aninhamento: no Scratch o que está dentro da boca
                 de um laço aparece deslocado para a direita. */
              marginLeft: linha.recuo * 18,
            }}>
            <TextoDeBloco texto={linha.texto} />
          </span>
        );
      })}
    </div>
  );
}

const Codigo = ({ linhas }: { linhas: string[] }) => (
  <pre className="ex-codigo">
    {linhas.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: l || '&nbsp;' }} />)}
  </pre>
);

/* Alta o bastante para a mais estreita das duas telas, que é sempre a que
   ocupa mais linhas: a mesma página no celular desce o que na tela larga cabe
   ao lado. Um quadro que corta o fim mostra meia página como página inteira. */
const ALTURA_DA_TELA = 260;

/**
 * A mesma página desenhada numa tela de largura declarada.
 *
 * ── Por que ela encolhe ──────────────────────────────────────────────────
 * Uma tela de 680px não cabe num celular de 420px, e deixar o excesso para
 * fora é o pior dos dois mundos: o quadro passa a mostrar só a coluna da
 * esquerda e fica **igual** ao quadro estreito ao lado. Quem lê conclui que a
 * consulta de mídia não faz nada — o contrário exato da lição, e sem nada na
 * tela dizendo que faltou pedaço.
 *
 * Então ela encolhe até caber, como encolhe a prévia de qualquer ferramenta de
 * layout. O texto fica pequeno; o arranjo, que é a lição, continua inteiro.
 *
 * E encolhe por `transform`, e não mudando a largura: o iframe continua
 * medindo os 680px declarados por baixo, e é a essa medida que a consulta de
 * mídia responde. Reduzir a largura de verdade faria o quadro responder à
 * pergunta errada e mostrar o outro estado com o rótulo do primeiro.
 */
function Telas({ larguras, pagina, titulo }: {
  larguras: number[];
  pagina: string;
  titulo: string;
}) {
  const fila = useRef<HTMLDivElement>(null);
  /* Zero até a primeira medição, e aí ninguém encolhe: no primeiro quadro
     pintado a escala já é a certa, sem um salto de tamanho à vista. */
  const [disponivel, setDisponivel] = useState(0);

  useEffect(() => {
    const el = fila.current;
    if (!el) return;
    const medir = () => setDisponivel(el.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  /*
    Uma escala só para as duas, ditada pela mais larga.

    Cada uma encolhendo por conta própria dava o avesso da lição: no celular a
    de 680px cabia reduzida a 60% e a de 340px cabia inteira, e a tela **menor**
    aparecia maior na página. É o defeito do emblema espremido no quadrado, em
    outro lugar — uma proporção que ninguém desenhou.

    Com a escala compartilhada, a de 680 continua tendo o dobro da de 340 em
    qualquer aparelho, que é a única coisa que estes dois quadros existem para
    mostrar.

    A moldura da caixa come um pixel de cada lado, e é ela que decide se o
    quadro cabe: descontar depois deixaria dois pixels da direita para fora,
    cortando justamente a borda da última coluna.
  */
  const util = Math.max(0, disponivel - 2);
  const escala = util ? Math.min(1, util / Math.max(...larguras)) : 1;

  return (
    <div className="ex-telas" ref={fila}>
      {larguras.map(largura => {
        return (
          <div className="ex-caixa" key={largura} style={{ width: Math.round(largura * escala) + 2 }}>
            <p className="ex-caixa-topo">Numa tela de {largura}px</p>
            <div className="ex-moldura" style={{ height: Math.round(ALTURA_DA_TELA * escala) }}>
              <iframe srcDoc={pagina} sandbox="" title={`Resultado em ${largura}px: ${titulo}`}
                style={{ width: largura, height: ALTURA_DA_TELA, transform: `scale(${escala})` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const ESTILO_DA_PAGINA = `
  body { font: 15px/1.5 system-ui, 'Segoe UI', Roboto, sans-serif; color: #201F1E;
    margin: 12px; background: #FFFFFF; }
  table { border-collapse: collapse; }
  th, td { border: 1px solid #B9B9B9; padding: 4px 9px; text-align: left; }
  caption { text-align: left; padding-bottom: 5px; font-weight: 600; }
  img { max-width: 130px; border-radius: 4px; background: #EDEDED; }
  nav a { margin-right: 10px; }
  input, button { font: inherit; padding: 3px 7px; }
`;

/*
  Marcação que só tem `<head>` não desenha nada.

  O exemplo do `<link rel="stylesheet">` é assim, e o quadro do navegador saía
  branco e vazio ao lado dele — a mesma promessa não cumprida que este arquivo
  veio desfazer, só que em branco em vez de errada. Sem nada a mostrar, não há
  quadro.
*/
const SO_DE_CABECALHO = /^(?:\s|<\/?(?:head|link|meta|title|style|script|base)\b[^>]*>|<!--[\s\S]*?-->)*$/i;

/* Local: um módulo que exporta qualquer coisa além de componente perde o
   Fast Refresh inteiro. */
const mostraAlgo = (html: string) => !SO_DE_CABECALHO.test(html.trim());

const paginaDeHtml = (html: string) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${ESTILO_DA_PAGINA}</style></head><body>${html}</body></html>`;

/* A folha de estilo vai no `<style>`, e não no corpo — foi essa a inversão que
   fazia o quadro "mostrar" a regra escrita em vez do efeito dela. */
const paginaDeCss = (css: string, marcacao: string) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${ESTILO_DA_PAGINA}${css}</style></head><body>${marcacao}</body></html>`;

/*
  O exemplo de DOM roda de verdade: a mesma página viva do laboratório, com o
  script dentro, numa origem opaca. Clicar no botão do exemplo faz o que o
  script diz, e o console embaixo mostra o que ele escreveu — que é o que a
  pessoa vai ver nas ferramentas do navegador logo depois.
*/
function PaginaComScript({ marcacao, script, titulo }: { marcacao: string; script: string; titulo: string }) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [entradas, setEntradas] = useState<EntradaDoConsole[]>([]);
  const [versao, setVersao] = useState(0);
  const pagina = montarPagina(arquivosDoExemplo(marcacao, script));
  useEffect(() => {
    setEntradas([]);
    const ouvir = (e: MessageEvent) => {
      if (!ehDaPagina(e.data) || e.source !== quadro.current?.contentWindow) return;
      const m = e.data as MensagemDaPagina;
      if (m.tipo === 'console') setEntradas(l => [...l, m.entrada]);
      else if (m.tipo === 'pedido') {
        (e.source as Window).postMessage({ fonte: FONTE_DA_PAGINA, tipo: 'resposta', id: m.id, resposta: respostaDaBrasilApi(m.url) }, '*');
      } else if (m.tipo === 'recarga') setVersao(v => v + 1);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, [pagina, versao]);
  return (
    <div className="ex-caixa">
      <p className="ex-caixa-topo">E a página fica assim</p>
      <iframe key={versao} ref={quadro} srcDoc={pagina} sandbox="allow-scripts allow-forms" title={`Resultado: ${titulo}`} />
      {entradas.length > 0 && (
        <pre className="ex-saida" aria-label="Console">{entradas.map(e => e.texto).join('\n')}</pre>
      )}
    </div>
  );
}

export function ExemploDaTeoria({ topico, mostraResultado }: {
  topico: TopicoDeVereda;
  /** A vereda mostra o resultado? Blocos e texto nunca mostram: não há um. */
  mostraResultado: boolean;
}) {
  if (topico.telas?.length) return <PassoAPasso telas={topico.telas} titulo={topico.titulo} />;

  /* Sem exemplo, nada: o tópico se sustenta na explicação. Um quadro vazio
     rotulado "Exemplo" seria a promessa não cumprida de sempre. */
  const exemplo = topico.exemplo;
  if (exemplo === undefined) return null;

  const como = topico.exemploComo ?? 'html';

  if (como === 'blocos') {
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className="ex-caixa">
          <p className="ex-caixa-topo">No Scratch, fica assim</p>
          <Blocos exemplo={exemplo} />
        </div>
      </>
    );
  }

  if (como === 'texto') {
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className="ex-caixa">
          <p className="ex-caixa-topo">Exemplo</p>
          <pre className="ex-codigo claro">{exemplo}</pre>
        </div>
      </>
    );
  }

  if (como === 'javascript') {
    /*
      O quadro do lado é o terminal, com o comando em cima: é o que a pessoa
      vai ver no laboratório ao rodar o mesmo programa, e é o que o Node de
      verdade escreve — `exemplosDeJavascript.test.ts` roda cada exemplo nele.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no programa.js</p>
            <Codigo linhas={realcarLinhasJavascript(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{`$ node programa.js\n${topico.exemploSaida || ''}`}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'servidor') {
    /*
      O quadro do lado é a troca com o cliente de testes, e não só o
      terminal: o servidor não escreve a resposta na tela, ele a manda pela
      rede. É a transcrição que o cliente do laboratório mostra, conferida no
      Express de verdade por `exemplosDeServidor.test.ts`.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no servidor.js</p>
            <Codigo linhas={realcarLinhasJavascript(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o cliente de testes recebe</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'csharp' || como === 'aspnet' || como === 'xunit') {
    /*
      O C# da CC-BE002. O de console mostra o terminal do dotnet run — os
      avisos e os erros do compilador antes de qualquer saída, que é a lição
      da vereda —; o servidor mostra a troca com o cliente de testes. Os dois
      são conferidos no simulador e no .NET de verdade por
      exemplosDeCsharp.test.ts.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">{como === 'xunit' ? 'Você escreve, no CantinaTestes.cs' : 'Você escreve, no Program.cs'}</p>
            <Codigo linhas={realcarLinhasCsharp(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">{como === 'csharp' ? 'E o terminal mostra' : como === 'xunit' ? 'E o dotnet test mostra' : 'E o cliente de testes recebe'}</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'c' || como === 'cpp') {
    /*
      O C da CC-SI001 e o C++ da CC-SI002: o código e o terminal dos dois
      comandos, o compilador e o ./cantina — ou o Valgrind, nos tópicos de
      memória. Com erro de compilação, o segundo comando nem aparece, que é a
      lição das duas veredas. exemplosDeC.test.ts e exemplosDeCpp.test.ts
      conferem o terminal no simulador, e o programa no gcc, no g++ e no
      Valgrind de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no {como === 'cpp' ? 'cantina.cpp' : 'cantina.c'}</p>
            <Codigo linhas={(como === 'cpp' ? realcarLinhasCpp : realcarLinhasC)(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'go') {
    /*
      O Go da CC-SI003: o main.go do módulo cantina e o terminal dos comandos
      — o go build e o ./cantina, ou os que o tópico disser —, com os pedidos
      ao serviço de pé quando o exemplo é um. Com erro de compilação, nada
      roda depois do go build. exemplosDeGo.test.ts confere o terminal no
      simulador, e os mesmos comandos e pedidos no Go de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no main.go</p>
            <Codigo linhas={realcarLinhasGo(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'rust') {
    /*
      O Rust da CC-SI004: o src/main.rs do pacote cantina e o terminal do
      cargo — o cargo run, ou os comandos que o tópico disser. Com erro de
      compilação, o programa não roda: o cargo para no erro. exemplosDeRust.test.ts
      confere o terminal no simulador, e o mesmo pacote no cargo de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no src/main.rs</p>
            <Codigo linhas={realcarLinhasRust(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'bash') {
    /*
      O Bash da CC-IE001: o que se digita no terminal, aberto na pasta da
      cantina, e o que cada linha escreve embaixo dela. Quando o tópico tem
      pedidos, o exemplo é o script fechamento.sh, e o terminal mostra os
      comandos que o rodam. exemplosDeBash.test.ts confere o terminal no
      simulador, e a mesma sessão no bash de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    const ehScript = !!topico.exemploPedidos;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">{ehScript ? 'Você escreve, no fechamento.sh' : 'Você digita, na pasta cantina'}</p>
            <Codigo linhas={realcarLinhasBash(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'docker') {
    /*
      O Docker da CC-IE002: o terminal na pasta da cantina, com o que cada
      linha escreveu embaixo dela. Com exemploArquivo, o exemplo é aquele
      arquivo da pasta — o Dockerfile, o compose.yaml —, e o terminal mostra as
      linhas digitadas depois de salvá-lo. exemplosDeDocker.test.ts confere o
      terminal no simulador e, no CI, no Docker de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    const arquivo = topico.exemploArquivo;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">{arquivo ? `Você escreve, no ${arquivo}` : 'Você digita, na pasta cantina'}</p>
            <Codigo linhas={realcarLinhasBash(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'java' || como === 'maven') {
    /*
      O Java da CC-BE003. O de um arquivo só mostra os dois comandos, o javac
      e o java — com erro de compilação, o segundo nem aparece, que é a lição
      da vereda —; o de projeto mostra o arquivo dele, o pom.xml ou o App.java,
      e os comandos do Maven. Os dois são conferidos no simulador e no JDK e no
      Maven de verdade por exemplosDeJava.test.ts.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    const arquivo = como === 'java' ? 'Main.java' : topico.exemploArquivo ?? 'App.java';
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no {arquivo}</p>
            <Codigo linhas={arquivo === 'pom.xml' ? realcarLinhas(exemplo) : realcarLinhasJava(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'flutter') {
    /*
      O código e o aplicativo dele rodando num celular — o mesmo hospedeiro do
      laboratório, carregado só quando um exemplo de Flutter aparece.
      `exemplosDeFlutter.test.ts` confere que a tela mostra o que a lição diz.
    */
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={mostraResultado ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no lib/main.dart</p>
            <Codigo linhas={realcarLinhasDart(exemplo)} />
          </div>
          {mostraResultado && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o celular mostra</p>
              <Suspense fallback={<p className="ex-saida">Abrindo o celular…</p>}>
                <ExemploDeFlutter codigo={exemplo} />
              </Suspense>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'android') {
    /*
      A atividade e o emulador com ela rodando — o mesmo hospedeiro do
      laboratório, carregado só quando um exemplo de Android aparece. Ele
      responde ao toque e gira, porque a lição de estado e a de ciclo de vida
      só se entendem mexendo. `exemplosDeAndroid.test.ts` confere a tela.
    */
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={mostraResultado ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, na MainActivity.kt</p>
            <Codigo linhas={realcarLinhasKotlin(exemplo)} />
          </div>
          {mostraResultado && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o emulador mostra</p>
              <Suspense fallback={<p className="ex-saida">Abrindo o emulador…</p>}>
                <ExemploDeAndroid codigo={exemplo} />
              </Suspense>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'swiftui') {
    /*
      A tela e o simulador de iPhone com ela rodando — o mesmo hospedeiro do
      laboratório, carregado só quando um exemplo de SwiftUI aparece. Ele
      responde ao toque e gira, porque a lição de estado só se entende
      mexendo. `exemplosDeSwiftUI.test.ts` confere a tela.
    */
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={mostraResultado ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, na ContentView.swift</p>
            <Codigo linhas={realcarLinhasSwift(exemplo)} />
          </div>
          {mostraResultado && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o simulador mostra</p>
              <Suspense fallback={<p className="ex-saida">Abrindo o simulador…</p>}>
                <ExemploDeSwiftUI codigo={exemplo} />
              </Suspense>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'swift') {
    /*
      O terminal com o swiftc, como no laboratório. Com erro de compilação, o
      quadro mostra o erro e nenhuma linha de saída. `exemplosDeSwift.test.ts`
      roda cada exemplo no simulador e, no CI, no Swift de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no main.swift</p>
            <Codigo linhas={realcarLinhasSwift(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{`$ swiftc main.swift -o clube && ./clube\n${topico.exemploSaida || ''}`}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'kotlin') {
    /*
      O terminal com o kotlinc, como no laboratório. Com erro de compilação,
      o quadro mostra o erro e nenhuma linha de saída. `exemplosDeKotlin.test.ts`
      roda cada exemplo no simulador e, no CI, no kotlinc de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no clube.kt</p>
            <Codigo linhas={realcarLinhasKotlin(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{`$ kotlinc clube.kt -include-runtime -d clube.jar && java -jar clube.jar\n${topico.exemploSaida || ''}`}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'dart') {
    /*
      O terminal com `dart run`, como no laboratório. Quando o exemplo não
      compila, o quadro mostra o erro do compilador e nenhuma linha de saída —
      é isso que a lição de compilação ensina, e `exemplosDeDart.test.ts` roda
      cada exemplo no simulador e, no CI, no Dart de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no clube.dart</p>
            <Codigo linhas={realcarLinhasDart(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{`$ dart run clube.dart\n${topico.exemploSaida || ''}`}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'react') {
    /*
      O quadro do lado é a página que o componente desenha, linha a linha —
      cada título, parágrafo, item e botão, na ordem da tela. Não é a página
      viva: montá-la pediria o compilador de nove megabytes só para ler a
      teoria. Quem garante que é a página de verdade é
      `exemplosDeReact.test.ts`, que compila cada exemplo com o mesmo
      compilador do laboratório, roda com o React de verdade e compara.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no App.tsx</p>
            <Codigo linhas={realcarLinhasTypescript(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E a página mostra</p>
              <div className="ex-pagina-react">
                {(topico.exemploSaida ?? '').split('\n').map((linha, i) => <p key={i}>{linha}</p>)}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'typescript') {
    /*
      O terminal ao lado mostra `tsc && node programa.js`, que é o que o botão
      Executar do laboratório digita: quando o compilador acha erro, é o erro
      dele que aparece, e o `node` nem roda. `exemplosDeTypescript.test.ts`
      roda cada exemplo com o compilador de verdade e confere o texto.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no programa.ts</p>
            <Codigo linhas={realcarLinhasTypescript(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o terminal mostra</p>
              <pre className="ex-saida">{`$ tsc && node programa.js\n${topico.exemploSaida || ''}`}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'python') {
    /*
      Em Python o resultado não é uma página: é o que o programa escreve. O
      painel ao lado é o mesmo painel de saída do laboratório, com as mesmas
      cores — o exemplo mostra a tela que a pessoa vai ver ao rodar o mesmo
      programa lá.

      Sem saída declarada não há painel: um quadro preto vazio rotulado "e o
      programa mostra" é a mesma promessa não cumprida de sempre. Os tópicos que
      falam de erro são assim de propósito — o que eles mostram é a mensagem, e
      ela mora no texto da lição.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no .py</p>
            <Codigo linhas={realcarLinhasPython(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o programa mostra</p>
              <pre className="ex-saida">{topico.exemploSaida || '(o programa não escreve nada)'}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'pandas') {
    /*
      O caderno da CC-BE004: o código de uma célula, e embaixo o que ela
      mostrou — a tabela como o pandas a escreve em texto, e a figura pela
      descrição dela. É a transcrição que exemplosDePandas.test.ts confere
      contra o pandas de verdade; a figura em si o laboratório desenha.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, numa célula do caderno</p>
            <Codigo linhas={realcarLinhasPython(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o caderno mostra</p>
              <pre className="ex-saida">{topico.exemploSaida || '(a célula não mostra nada)'}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'r') {
    /*
      O RStudio da CC-BE005: o código no script, e o console como ele ficou
      depois de rodar linha por linha — o prompt, o "+" da linha que continua,
      o [1] na frente do valor, o aviso. O gráfico aparece pela descrição, e
      o laboratório o desenha. É a transcrição que exemplosDeR.test.ts confere
      contra o R de verdade.
    */
    const comSaida = mostraResultado && topico.exemploSaida !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={comSaida ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no script</p>
            <Codigo linhas={realcarLinhasR(exemplo)} />
          </div>
          {comSaida && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E o console mostra</p>
              <pre className="ex-saida">{topico.exemploSaida}</pre>
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'sql') {
    /*
      Em SQL o resultado é uma tabela, e se desenha como a grade do editor de
      banco a desenha: cabeçalho, uma linha por registro, NULL apagado. Quando o
      exemplo mostra uma recusa, o quadro é a mensagem, com a linha — que é o
      que o painel de Mensagens do laboratório mostra.
    */
    const saida = mostraResultado ? topico.exemploSaida : undefined;
    const erro = saida?.startsWith('Erro') ? saida : null;
    const tabela = saida !== undefined && !erro ? lerResultado(saida) : null;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={saida !== undefined ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no editor de banco</p>
            <Codigo linhas={realcarLinhasSql(exemplo)} />
          </div>
          {saida !== undefined && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">{erro ? 'E o banco recusa' : 'E o banco devolve'}</p>
              {erro ? <pre className="ex-saida ex-erro">{erro}</pre> : (
                <div className="ex-grade-rolo">
                  <table className="ex-grade">
                    <thead><tr>{tabela!.colunas.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
                    <tbody>
                      {tabela!.linhas.map((l, i) => (
                        <tr key={i}>{l.map((v, j) => <td key={j} className={v === 'NULL' ? 'ex-nulo' : undefined}>{v}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </>
    );
  }

  if (como === 'dom') {
    /* Sem marcação não há página em que o script mexer, e um quadro em
       branco seria a promessa não cumprida de sempre. */
    const temPagina = mostraResultado && topico.exemploMarcacao !== undefined;
    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={temPagina ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no script.js</p>
            <Codigo linhas={realcarLinhasJavascript(exemplo)} />
          </div>
          {temPagina && <PaginaComScript marcacao={topico.exemploMarcacao!} script={exemplo} titulo={topico.titulo} />}
        </div>
      </>
    );
  }

  if (como === 'css') {
    /* Sem marcação, não há resultado a mostrar — e um quadro vazio rotulado
       "o navegador mostra" seria a mesma promessa não cumprida de antes. */
    const temPagina = mostraResultado && !!topico.exemploMarcacao;
    const larguras = topico.exemploLarguras ?? [];
    const pagina = paginaDeCss(exemplo, topico.exemploMarcacao ?? '');

    /*
      Duas telas, e então o código vai por cima em vez de ao lado.

      Cada quadro tem a largura da tela que representa, e dois deles ao lado de
      meia coluna não caberiam em lugar nenhum. Por cima, os dois ficam à vista
      juntos — que é a única forma de comparar um com o outro.
    */
    if (temPagina && larguras.length > 0) {
      return (
        <>
          <style>{CSS_EXEMPLO}</style>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no .css</p>
            <Codigo linhas={realcarLinhasCss(exemplo)} />
          </div>
          <Telas larguras={larguras} pagina={pagina} titulo={topico.titulo} />
        </>
      );
    }

    return (
      <>
        <style>{CSS_EXEMPLO}</style>
        <div className={temPagina ? 'ex-dupla' : ''}>
          <div className="ex-caixa">
            <p className="ex-caixa-topo">Você escreve, no .css</p>
            <Codigo linhas={realcarLinhasCss(exemplo)} />
          </div>
          {temPagina && (
            <div className="ex-caixa">
              <p className="ex-caixa-topo">E a página fica assim</p>
              <iframe srcDoc={pagina} sandbox="" title={`Resultado: ${topico.titulo}`} />
            </div>
          )}
        </div>
      </>
    );
  }

  const temResultado = mostraResultado && mostraAlgo(exemplo);
  return (
    <>
      <style>{CSS_EXEMPLO}</style>
      <div className={temResultado ? 'ex-dupla' : ''}>
        <div className="ex-caixa">
          <p className="ex-caixa-topo">Você escreve</p>
          <Codigo linhas={realcarLinhas(exemplo)} />
        </div>
        {temResultado && (
          <div className="ex-caixa">
            <p className="ex-caixa-topo">O navegador mostra</p>
            <iframe srcDoc={paginaDeHtml(exemplo)}
              sandbox="" title={`Resultado: ${topico.titulo}`} />
          </div>
        )}
      </div>
    </>
  );
}
