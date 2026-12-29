import { useContext, useEffect, useRef, useState } from 'react';
import { CAMADA_DA_PLATAFORMA } from '../labs/camadas';
import { instalarToqueLongo } from '../labs/toqueLongo';
import { ouvirCuriosidadesDaMoldura } from '../labs/curiosidadesDaMoldura';
import { NoBastidor } from './bastidor';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, ArrowLeft, X, ListChecks, MonitorSmartphone, LifeBuoy, Lightbulb } from 'lucide-react';

/*
 * A moldura do laboratório que imita um programa.
 *
 * Antes, a janela do Word era um cartão dentro da página: barra de menu da
 * plataforma em cima, migalha de pão, lista de tarefas acima dela, e só então o
 * programa. Quem olhava via um site mostrando uma figura de um Word. A ideia
 * aqui é a outra: a tela inteira é o programa, e a plataforma volta por cima.
 *
 * ── Onde a plataforma reaparece ──────────────────────────────────────────
 * No computador, a lista de tarefas é um **painel lateral**, do jeito que o
 * próprio Word põe os dele — Estilos, Navegação, Restringir Edição. Não é
 * enxerto: é a forma que o programa imitado já usa, e fechar um painel é gesto
 * que o desbravador vai repetir na escola.
 *
 * No celular não cabe painel lateral, e o Word também não põe um lá: vira uma
 * **bolha** no canto, que recolhe para um botão. A escolha entre as duas é do
 * CSS, por largura — sem ouvir redimensionamento, sem estado, sem descompasso
 * entre o que o JavaScript acha e o que a tela mostra.
 *
 * ── O que a sobreposição não cobre ───────────────────────────────────────
 * Barra de título e faixa de opções ficam livres. São elas que o desbravador
 * precisa reconhecer depois, e tapá-las para caber um aviso da plataforma seria
 * esconder justamente a matéria. Canto inferior e lateral são de quem sobrepõe.
 *
 * ── E o caminho de volta ─────────────────────────────────────────────────
 * A moldura cobre a barra de navegação, então ela precisa devolver a saída: a
 * cápsula tem a seta para a trilha e o progresso. Sem isso, sair da lição
 * dependeria do botão voltar do navegador — que existe, mas ninguém deve
 * precisar dele para sair de uma tela.
 *
 * Serve a qualquer laboratório que imite um programa. Os que não imitam nada —
 * ordenar, classificar, escrever — continuam sendo tela da plataforma: moldura
 * de aplicativo neles seria fantasia sem ganho.
 */

export interface TarefaDoLaboratorio {
  id: string;
  titulo: string;
  /** O que ainda falta. Aparece só enquanto a tarefa não está feita. */
  detalhe?: string;
  /** Onde, dentro do programa imitado, isso se resolve. */
  onde?: string;
  /**
   * O caminho inteiro, clique a clique, para quem empacou. Não aparece de
   * saída: a moldura oferece depois de um tempo sem ninguém concluir nada.
   * Escreva na ordem em que se faz, e nomeando o que está na tela — "o menu
   * ⋯", "a caixinha à esquerda do nome" —, porque quem lê isto é justamente
   * quem não está achando.
   */
  passos?: string[];
  /**
   * Quanto da tarefa já está feito, quando ela tem partes — "2 de 3
   * conferem". Aparece só enquanto a tarefa não está feita.
   *
   * Tarefa vermelha que cobre três coisas não diz se falta uma ou as três, e
   * quem já acertou duas relê as três, acha tudo certo e desiste. O andamento
   * conta partes; dizer **quais** é do programa, onde a coisa está.
   */
  andamento?: string;
  /**
   * Uma dica por item que está errado agora, na ordem em que vale pedir: o que
   * foi marcado a mais ou classificado errado diz **por que não**, o que falta
   * diz **onde olhar**. Nunca a resposta.
   *
   * A moldura mostra uma de cada vez, e só a pedido ("Pedir uma dica"). Ela
   * lembra as pedidas pelo texto, então a dica de um item consertado some
   * sozinha, e a do item seguinte só aparece quando alguém pede — corrigir
   * enquanto a pessoa ainda pensa seria responder por ela. Antes de qualquer
   * resposta a lista é vazia, e o botão não aparece.
   */
  dicas?: readonly string[];
  feita: boolean;
}

interface Props {
  /** Código do percurso, para a cápsula. É rótulo, e não endereço. */
  trilha: string;
  /**
   * Para onde a seta de voltar leva.
   *
   * Era deduzido: a cápsula montava `/especialidade/${trilha}`. Nos oito
   * laboratórios de trilha isso estava certo por acidente — o código é mesmo o
   * de uma especialidade. Nos três de vereda a seta levava a
   * `/especialidade/CC001`, uma especialidade que não existe, e o único caminho
   * de volta virava o botão do navegador.
   *
   * Agora é dito, e não deduzido. O rótulo e o endereço eram a mesma coisa por
   * coincidência, e coincidência não é contrato.
   */
  voltarPara: string;
  /** O nome da lição, na cápsula do computador. */
  titulo: string;
  /**
   * O programa imitado, em uma palavra — 'explorador', 'word',
   * 'editor-de-codigo'. Não vai para a tela: é por ele que a moldura lembra
   * se já avisou sobre a tela pequena. Dois laboratórios que imitam o mesmo
   * programa passam o mesmo valor, e aí o aviso vale para os dois.
   */
  programa: string;
  /**
   * Se esta lição imita mesmo um programa de computador.
   *
   * O aviso de tela pequena diz, com todas as letras, que o laboratório imita
   * um programa e que no celular os botões encolhem. Numa lição que não imita
   * nada — uma lista de perguntas a classificar, uma escolha a fazer — isso é
   * falso, e o aviso pede que a pessoa vá procurar um computador para uma tela
   * que funciona perfeitamente no telefone dela.
   *
   * É a mesma regra do resto da casa, vista do outro lado: laboratório que não
   * imita nada continua sendo tela da plataforma, e tela da plataforma não
   * avisa nada sobre programa nenhum.
   */
  imitaPrograma?: boolean;
  tarefas: TarefaDoLaboratorio[];
  /** Mensagem passageira do laboratório — erro, dica, retorno de um clique. */
  aviso?: string;
  /** O programa imitado. */
  children: React.ReactNode;
  /** As ações da lição: entregar, recomeçar. Ficam no pé do painel. */
  acoes?: React.ReactNode;
  /**
   * Altura, em pixels, do que o programa imitado já tem colado no pé da tela —
   * barra de tarefas, régua de status. A cápsula e a bolha da plataforma sobem
   * essa altura para não tapá-lo: é a mesma regra da barra de título, que o que
   * o desbravador precisa reconhecer depois não se cobre.
   */
  rodape?: number;
}

/*
  O aviso de tela pequena.

  Estes laboratórios imitam programas de computador, e programa de computador
  foi desenhado para tela de computador: a janela encolhe até caber num
  celular, mas o que ela mostra fica menor do que o desbravador vai encontrar
  na escola. Dizer isso uma vez é honesto; repetir a cada lição é estorvo — daí
  a lembrança guardada.

  ── Uma vez por programa, e não uma vez na vida ──
  A lembrança era uma chave só para tudo. Quem dispensasse o aviso no
  Explorador nunca mais o via — nem ao abrir o editor de código, que é onde
  escrever pelo celular custa mais caro. Dispensar o aviso de um programa não
  é dizer que já se conhece o próximo: cada programa imitado avisa uma vez, e
  os dois laboratórios que imitam o mesmo editor avisam juntos.

  Guardada com try, como todo acesso a localStorage nesta base: em navegação
  privada ele lança, e um aviso não pode derrubar o laboratório.
*/
const CHAVE_AVISO = 'trilha:aviso-tela-pequena:';

/*
  Quanto tempo sem ninguém concluir nada até a moldura oferecer o passo a passo.

  Era um minuto e meio, e para a tarefa da vez só. As duas coisas custaram
  gente: noventa segundos olhando uma lista vermelha sem saber o que fazer é
  o tempo em que um desbravador de dez anos fecha a aba, e quem empacava na
  terceira tarefa nunca recebia ajuda, porque o convite era sempre da
  primeira. Hoje o passo a passo de **toda** tarefa por fazer está a um clique
  desde o começo, recolhido ("Como fazer?"), e o que o tempo faz é chamar a
  atenção para o da tarefa da vez. Continua sendo convite, e não despejo:
  nada abre sozinho.

  Por que tempo, e não contar erro: o laboratório usa o mesmo `aviso` para
  corrigir e para explicar o que deu certo. Contar aviso ofereceria ajuda a
  quem está acertando, que é o contrário do que se quer.
*/
const SEGUNDOS_ATE_OFERECER = 45;

function jaAvisado(programa: string): boolean {
  try { return localStorage.getItem(CHAVE_AVISO + programa) === '1'; } catch { return false; }
}

function marcarAvisado(programa: string): void {
  try { localStorage.setItem(CHAVE_AVISO + programa, '1'); } catch { /* sem memória, avisa de novo */ }
}

/*
  A camada da plataforma, acima do programa imitado.

  Enquanto o miolo era só componente nosso, `z-10` bastava. O Scratch de verdade
  trouxe a escala de empilhamento dele junto: a paleta de blocos é 40, a barra
  de menus 491, e a cápsula da plataforma sumiu **atrás** da paleta — desenhada,
  ilegível e não clicável. O que se perdia ali era o caminho de volta, que é a
  razão de a moldura existir: sem ele, sair da lição vira botão voltar do
  navegador.

  600 fica acima de tudo que o Scratch pinta como interface, e abaixo do menu de
  contexto dele (10000) e das dicas (999) — cobrir o menu que a pessoa acabou de
  abrir seria trocar um defeito por outro — e é por isso que os menus dos
  programas imitados ficam acima desta camada, em `camadas.ts`.
*/

/*
  O painel de tarefas é branco, e o que cai dentro dele vem da plataforma.

  `acoes` é escrito pelo laboratório, com as classes de botão da plataforma —
  que foram medidas contra o fundo escuro do aplicativo: `--color-text-soft` é
  #C6C6CC, 8.9:1 ali e **1.7:1** aqui, e `--color-bg-hover` é branco a 9%, que
  sobre branco não é nada. O resultado era "Recomeçar" quase invisível em cinco
  laboratórios — e "Recomeçar" é a saída de quem estragou o exercício.

  A moldura é dona desta superfície, então é ela que diz a cor. Só o painel: a
  bolha do celular é escura, e ali as mesmas classes estão certas — por isso a
  regra é escopada, e não uma troca global.

  É a mesma lição já escrita para os `h1..h4` quase brancos: superfície clara
  dentro desta moldura precisa dizer a própria cor.
*/
export const CSS_DA_MOLDURA = `
.lab-painel-claro { color: #201F1E; }
.lab-painel-claro .btn-secondary {
  background: #F3F2F1; color: #201F1E; border-color: #C8C6C4;
}
.lab-painel-claro .btn-secondary:hover:not(:disabled) {
  background: #EDEBE9; color: #201F1E; border-color: #B3B0AD;
}
.lab-painel-claro .btn-ghost { color: #2B579A; }
.lab-painel-claro .btn-ghost:hover:not(:disabled) { background: #EDEBE9; color: #1F3F70; }
`;

/*
  O que fica atrás do conteúdo, e ele depende de quem está desenhando.

  O cinza claro é a mesa de um programa de escritório, e o programa imitado
  pinta a própria janela por cima dele. Tela da plataforma não pinta nada: os
  cartões dela são translúcidos, com texto quase branco, e foram medidos contra
  a base do moiré. Sobre o cinza claro eles viravam um véu cinza com letra
  branca — o caderno da CC-ES009, o da CC-DG002 e o módulo 8 da CC-ES008 saíam
  ilegíveis, e nada estourava. Quem viu foi o Chromium.
*/
export const FUNDO_DO_PROGRAMA = '#E6E6E6';
export const FUNDO_DA_PLATAFORMA = 'rgb(29, 29, 29)';

export default function LaboratorioEmTelaCheia({
  trilha, voltarPara, titulo, programa, imitaPrograma = true,
  tarefas, aviso, children, acoes, rodape = 0,
}: Props) {
  const noBastidor = useContext(NoBastidor);
  const [painelAberto, setPainelAberto] = useState(true);
  const [avisoDeTela, setAvisoDeTela] = useState(() => imitaPrograma && !jaAvisado(programa));
  /* Com o aviso de pé a bolha começa fechada: dois painéis escuros empilhados
     num celular são um só borrão, e o aviso vem antes da lista de tarefas. */
  const [bolhaAberta, setBolhaAberta] = useState(() => !imitaPrograma || jaAvisado(programa));
  const [ajudaOferecida, setAjudaOferecida] = useState(false);
  /* Quais passos a passo estão abertos, por tarefa: dá para abrir o de
     qualquer uma, e não só o da tarefa da vez. */
  const [ajudasAbertas, setAjudasAbertas] = useState<ReadonlySet<string>>(() => new Set());
  const alternarAjuda = (id: string) => setAjudasAbertas(atual => {
    const nova = new Set(atual);
    if (nova.has(id)) nova.delete(id); else nova.add(id);
    return nova;
  });

  /* As dicas pedidas, por tarefa, guardadas pelo texto — ver `dicas`. */
  const [dicasPedidas, setDicasPedidas] = useState<Readonly<Record<string, readonly string[]>>>({});
  const pedirDica = (tarefa: TarefaDoLaboratorio) => {
    const ja = dicasPedidas[tarefa.id] ?? [];
    const proxima = (tarefa.dicas ?? []).find(d => !ja.includes(d));
    if (proxima) setDicasPedidas(atual => ({ ...atual, [tarefa.id]: [...(atual[tarefa.id] ?? []), proxima] }));
  };

  const feitas = tarefas.filter(t => t.feita).length;
  const proporcao = tarefas.length ? feitas / tarefas.length : 0;

  /* A tarefa da vez: a primeira que ainda não foi feita. É dela que o passo a
     passo fala, e é ela que reinicia a contagem ao ser concluída. */
  const daVez = tarefas.find(t => !t.feita);
  const passos = daVez?.passos ?? [];

  useEffect(() => {
    setAjudaOferecida(false);
    setAjudasAbertas(new Set());
    if (!passos.length) return;
    const conta = setTimeout(() => setAjudaOferecida(true), SEGUNDOS_ATE_OFERECER * 1000);
    return () => clearTimeout(conta);
    /* Depende do id, e não do vetor de passos: o vetor é literal escrito no
       laboratório, então é outro objeto a cada render, e a contagem
       reiniciaria sozinha para sempre. */
  }, [daVez?.id, passos.length]);

  /* Segurar o dedo abre o menu do botão direito, em todo laboratório de uma
     vez — `toqueLongo.ts` diz por quê, e por que mora aqui e não em cada
     menu. */
  const raiz = useRef<HTMLDivElement | null>(null);
  useEffect(() => (raiz.current ? instalarToqueLongo(raiz.current) : undefined), []);

  /* O atalho e o botão direito que o programa imitado atendeu viram
     curiosidade aqui, uma vez para todos os laboratórios — ver
     `curiosidadesDaMoldura.ts`. */
  useEffect(() => ouvirCuriosidadesDaMoldura(window), []);

  /* A página atrás não deve rolar por baixo da moldura: no celular isso vira
     aquele arrasto que devolve a tela para um lugar que ninguém pediu. */
  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = anterior; };
  }, []);

  /*
    O convite e o passo a passo. Convite, e não abertura automática: quem está
    tentando merece a chance de achar sozinho — o que não pode é ficar sem
    saída. Toda tarefa por fazer tem o seu, recolhido; a da vez ganha o
    destaque amarelo depois de um tempo sem nada concluído. Some junto com a
    tarefa, quando ela é concluída.
  */
  const Ajuda = ({ tarefa, escuro }: { tarefa: TarefaDoLaboratorio; escuro?: boolean }) => {
    const seus = tarefa.passos ?? [];
    if (tarefa.feita || !seus.length) return null;
    const aberta = ajudasAbertas.has(tarefa.id);
    const destaque = ajudaOferecida && tarefa.id === daVez?.id;
    /* No escuro, o convite é vermelho como todo enfeite; o "Travou?" é âmbar,
       porque aí ele já é estado: a tarefa está parada. */
    const cor = escuro ? (destaque ? 'var(--color-secondary)' : 'var(--color-destaque)') : (destaque ? '#8A5700' : '#2B579A');
    const fundo = destaque || aberta ? (escuro ? 'rgba(255,255,255,0.06)' : '#FFF8E1') : 'transparent';
    const rotulo = aberta
      ? 'Esconder o passo a passo'
      : destaque ? 'Travou? Veja o passo a passo' : 'Como fazer?';

    return (
      <div style={{ marginTop: 6, background: fundo, borderRadius: 6, padding: destaque || aberta ? '8px 10px' : '2px 0' }}>
        <button onClick={() => alternarAjuda(tarefa.id)}
          className="flex items-center gap-1.5 w-full text-left"
          aria-expanded={aberta}
          style={{ fontSize: 11.5, fontWeight: destaque || aberta ? 700 : 600, color: cor }}>
          <LifeBuoy className="w-3.5 h-3.5 flex-none" />
          {rotulo}
          {aberta
            ? <ChevronUp className="w-3.5 h-3.5 ml-auto flex-none" />
            : <ChevronDown className="w-3.5 h-3.5 ml-auto flex-none" />}
        </button>
        {aberta && (
          <ol style={{ marginTop: 6, paddingLeft: 16, listStyle: 'decimal', fontSize: 11.5, color: escuro ? 'var(--color-text-muted)' : '#3B3A39' }}>
            {seus.map((passo, i) => (
              <li key={i} style={{ marginBottom: 4 }}>{passo}</li>
            ))}
          </ol>
        )}
      </div>
    );
  };

  const Andamento = ({ tarefa, escuro }: { tarefa: TarefaDoLaboratorio; escuro?: boolean }) =>
    tarefa.feita || !tarefa.andamento ? null : (
      <p data-andamento style={{
        marginTop: 3, fontSize: 10.5, fontWeight: 700,
        color: escuro ? 'var(--color-secondary)' : '#0B5A2A',
      }}>
        Andamento: {tarefa.andamento}
      </p>
    );

  /*
    A dica pedida, item por item. É o `porque` das alternativas erradas das
    questões, levado às tarefas de escolher: o erro vira explicação, e não
    mais uma tentativa às cegas.
  */
  const Dicas = ({ tarefa, escuro }: { tarefa: TarefaDoLaboratorio; escuro?: boolean }) => {
    const todas = tarefa.dicas ?? [];
    if (tarefa.feita || !todas.length) return null;
    const ja = dicasPedidas[tarefa.id] ?? [];
    const vistas = todas.filter(d => ja.includes(d));
    const resta = todas.some(d => !ja.includes(d));
    const cor = escuro ? 'var(--color-destaque)' : '#2B579A';
    return (
      <div data-dicas style={{ marginTop: 4 }}>
        {vistas.map(d => (
          <p key={d} data-dica style={{
            marginTop: 4, padding: '6px 8px', borderRadius: 6, fontSize: 11.5,
            background: escuro ? 'rgba(255,255,255,0.06)' : '#EEF4FB',
            color: escuro ? 'var(--color-text-muted)' : '#201F1E',
          }}>
            <Lightbulb className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" style={{ color: cor }} aria-hidden="true" />
            {d}
          </p>
        ))}
        {resta && (
          <button onClick={() => pedirDica(tarefa)}
            className="flex items-center gap-1.5 text-left"
            style={{ marginTop: 4, fontSize: 11.5, fontWeight: 600, color: cor }}>
            <Lightbulb className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
            {vistas.length ? 'Pedir outra dica' : 'Pedir uma dica'}
          </button>
        )}
      </div>
    );
  };

  const Marca = ({ feita }: { feita: boolean }) => (
    <span aria-hidden="true" style={{
      flex: 'none', width: 15, height: 15, borderRadius: '50%', marginTop: 2,
      border: feita ? 'none' : '1.5px solid #C8C6C4',
      background: feita ? '#107C41' : 'transparent',
      color: '#fff', fontSize: 10, lineHeight: '15px', textAlign: 'center',
    }}>{feita ? '✓' : ''}</span>
  );

  /* Depois de todos os ganchos, que o React conta pela ordem. */
  if (noBastidor) {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col" style={{ background: imitaPrograma ? FUNDO_DO_PROGRAMA : FUNDO_DA_PLATAFORMA }}>
        <style>{CSS_DA_MOLDURA}</style>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
      </div>
    );
  }

  return (
    <div ref={raiz} data-moldura-do-laboratorio className="fixed inset-0 z-[60] flex flex-col" style={{ background: imitaPrograma ? FUNDO_DO_PROGRAMA : FUNDO_DA_PLATAFORMA }}>
      <style>{CSS_DA_MOLDURA}</style>
      <div className="flex-1 flex min-h-0">
        {/* O programa imitado. As marcas `data-` desta moldura dizem ao aviso
            de conquista onde ele pousa — ver `AvisoDeConquista`. */}
        <div data-programa-da-moldura className="flex-1 min-w-0 flex flex-col overflow-hidden">{children}</div>

        {/* A · painel lateral, como os painéis do próprio Word */}
        {painelAberto && (
          <aside className="hidden lg:flex flex-col w-[286px] shrink-0 min-h-0"
            style={{ background: '#FFFFFF', borderLeft: '1px solid #E1DFDD', color: '#201F1E' }}>
            <div className="flex items-center gap-2 px-3 py-2.5"
              style={{ borderBottom: '1px solid #E1DFDD' }}>
              <ListChecks className="w-4 h-4" style={{ color: '#2B579A' }} />
              {/* A cor vem escrita aqui porque a plataforma pinta h1..h4 de
                  quase branco — regra certa num aplicativo escuro, e invisível
                  em cima de painel branco. Toda superfície clara dentro desta
                  moldura precisa dizer a própria cor. */}
              <h2 style={{ fontSize: 13, fontWeight: 700, color: '#201F1E' }}>Tarefas do laboratório</h2>
              <button onClick={() => setPainelAberto(false)} aria-label="Fechar o painel de tarefas"
                className="ml-auto" style={{ color: '#605E5C' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="px-3 py-2" style={{ fontSize: 11, color: '#605E5C', borderBottom: '1px solid #F3F2F1' }}>
              {feitas} de {tarefas.length} concluídas
            </p>

            {/* Só a lista rola: com sete tarefas, um pé rolante esconderia o
                botão de entregar justamente quando ele aparece. */}
            <div className="flex-1 min-h-0 overflow-auto">
              {tarefas.map(t => (
                <div key={t.id} className="flex gap-2 px-3 py-2.5" data-tarefa={t.id} data-feita={t.feita ? 'sim' : 'nao'}
                  style={{ borderBottom: '1px solid #F3F2F1', fontSize: 12, color: '#3B3A39' }}>
                  <Marca feita={t.feita} />
                  <div className="min-w-0">
                    <p style={{ fontWeight: t.feita ? 400 : 600 }}>{t.titulo}</p>
                    {!t.feita && t.detalhe && (
                      <p style={{ marginTop: 2, color: '#605E5C' }}>{t.detalhe}</p>
                    )}
                    <Andamento tarefa={t} />
                    <Dicas tarefa={t} />
                    {!t.feita && t.onde && (
                      <p style={{ marginTop: 3, color: '#2B579A', fontSize: 10.5 }}>{t.onde}</p>
                    )}
                    <Ajuda tarefa={t} />
                  </div>
                </div>
              ))}
            </div>

            {(acoes || aviso) && (
              <div className="lab-painel-claro px-3 py-3 shrink-0" style={{ borderTop: '1px solid #E1DFDD' }}>
                {aviso && (
                  <p className="mb-2" style={{ fontSize: 11.5, color: '#8A5700', background: '#FFF4CE', padding: '8px 10px', borderRadius: 4 }}>
                    {aviso}
                  </p>
                )}
                {acoes}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Reabrir o painel, quando fechado */}
      {!painelAberto && (
        <button onClick={() => setPainelAberto(true)}
          className="hidden lg:flex items-center gap-2 absolute right-4 top-1/2 -translate-y-1/2 px-3 py-2 rounded-l-lg"
          style={{ zIndex: CAMADA_DA_PLATAFORMA, background: '#FFFFFF', border: '1px solid #E1DFDD', borderRight: 'none', color: '#2B579A', fontSize: 12 }}>
          <ListChecks className="w-4 h-4" /> {feitas}/{tarefas.length}
        </button>
      )}

      {/* A cápsula da plataforma: o caminho de volta e o progresso, nos dois tamanhos */}
      {/* Acima da barra de status, e não em cima dela: a régua de baixo do
          programa continua legível, que é a regra desta moldura — o que a
          pessoa precisa reconhecer depois não se cobre. */}
      <div data-plataforma-no-pe className="hidden lg:flex absolute left-3 items-center gap-2.5 rounded-full pl-2 pr-3.5 py-1.5"
        style={{
          zIndex: CAMADA_DA_PLATAFORMA,
          bottom: 36 + rodape,
          background: 'rgba(10, 11, 16, 0.74)',
          backdropFilter: 'blur(14px) saturate(140%)',
          WebkitBackdropFilter: 'blur(14px) saturate(140%)',
          border: '1px solid rgba(255,255,255,0.13)',
          boxShadow: '0 10px 26px rgba(0,0,0,0.5)',
          color: 'var(--color-text)',
        }}>
        <Link to={voltarPara} aria-label={`Voltar para ${trilha}`}
          style={{ color: 'var(--color-primary-hover)', display: 'flex' }}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <span className="font-bold" style={{ fontSize: 11.5 }}>{trilha}</span>
        <span className="hidden sm:inline" style={{ fontSize: 11.5, color: 'var(--color-text-dim)' }}>{titulo}</span>
        <span style={{ width: 58, height: 4, borderRadius: 3, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
          <span style={{ display: 'block', height: '100%', width: `${proporcao * 100}%`, background: 'var(--color-success)' }} />
        </span>
        <span style={{ fontSize: 11.5, color: 'var(--color-text-dim)' }}>{feitas}/{tarefas.length}</span>
      </div>

      {/* B · a bolha do celular */}
      <div data-plataforma-no-pe className="lg:hidden absolute right-3 rounded-2xl"
        style={{
          zIndex: CAMADA_DA_PLATAFORMA,
          bottom: 36 + rodape,
          width: bolhaAberta ? 'min(320px, calc(100vw - 24px))' : 'auto',
          background: 'rgba(10, 11, 16, 0.78)',
          backdropFilter: 'blur(14px) saturate(140%)',
          WebkitBackdropFilter: 'blur(14px) saturate(140%)',
          border: '1px solid rgba(255,255,255,0.13)',
          boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
          color: 'var(--color-text)',
        }}>
        {/* No celular a bolha é a plataforma inteira: a seta de voltar entra
            aqui, e a cápsula some. Duas peças flutuantes numa tela de 390 px
            disputariam o mesmo canto — foi o que aconteceu na primeira
            tentativa, com a bolha por cima da cápsula. */}
        <button onClick={() => setBolhaAberta(a => !a)}
          className="flex items-center gap-2 w-full px-3 py-2"
          aria-expanded={bolhaAberta}>
          <Link to={voltarPara} aria-label={`Voltar para ${trilha}`}
            onClick={e => e.stopPropagation()}
            style={{ color: 'var(--color-primary-hover)', display: 'flex' }}>
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span style={{ fontSize: 12, fontWeight: 700 }}>{feitas}/{tarefas.length} tarefas</span>
          {bolhaAberta
            ? <ChevronDown className="w-4 h-4 ml-auto" style={{ color: 'var(--color-text-dim)' }} />
            : <ChevronUp className="w-4 h-4 ml-auto" style={{ color: 'var(--color-text-dim)' }} />}
        </button>

        {bolhaAberta && (
          <div className="px-3 pb-3 max-h-[46vh] overflow-auto">
            {aviso && (
              <p className="mb-2 p-2 rounded-lg" style={{ fontSize: 11.5, backgroundColor: 'var(--color-warning-a10)' }}>
                {aviso}
              </p>
            )}
            <ul className="flex flex-col gap-2">
              {tarefas.map(t => (
                <li key={t.id} className="flex gap-2" style={{ fontSize: 12.5 }}>
                  <span aria-hidden="true" style={{ color: t.feita ? 'var(--color-success)' : 'var(--color-text-faint)' }}>
                    {t.feita ? '✓' : '○'}
                  </span>
                  <div className="min-w-0">
                    <p style={{ color: t.feita ? 'var(--color-success)' : 'var(--color-text)' }}>{t.titulo}</p>
                    <Andamento tarefa={t} escuro />
                    <Dicas tarefa={t} escuro />
                    {!t.feita && t.onde && (
                      <p style={{ fontSize: 11, color: 'var(--color-destaque)' }}>{t.onde}</p>
                    )}
                    <Ajuda tarefa={t} escuro />
                  </div>
                </li>
              ))}
            </ul>
            {acoes && <div className="mt-3">{acoes}</div>}
          </div>
        )}
      </div>

      {/*
        O aviso de tela pequena, uma vez só.

        Aparece abaixo de 768 px — celular. Tablet em pé já tem 768 e passa
        sem aviso, que é o que a mensagem promete. Vem como faixa de baixo, e
        não como caixa no meio: barra de título e faixa de opções do programa
        imitado são o que o desbravador precisa reconhecer depois, e um aviso
        em cima delas esconderia justamente a matéria.
      */}
      {avisoDeTela && (
        <div data-plataforma-no-pe className="md:hidden absolute inset-x-0 bottom-0 p-3"
          style={{ zIndex: CAMADA_DA_PLATAFORMA + 1 }}>
          <div className="flex items-start gap-3 rounded-2xl p-3"
            style={{
              background: 'rgba(10, 11, 16, 0.94)',
              backdropFilter: 'blur(14px) saturate(140%)',
              WebkitBackdropFilter: 'blur(14px) saturate(140%)',
              border: '1px solid rgba(255,255,255,0.15)',
              boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
              color: 'var(--color-text)',
            }}>
            <MonitorSmartphone className="w-5 h-5 flex-none" style={{ color: 'var(--color-secondary)' }} />
            <div className="min-w-0">
              <p style={{ fontSize: 13, fontWeight: 700 }}>Melhor numa tela maior</p>
              <p className="mt-1" style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                Este laboratório imita um programa de computador, e no celular ele
                fica apertado: os botões encolhem e algumas colunas somem. Dá para
                fazer tudo por aqui, mas num tablet ou num computador você vê a
                tela do jeito que vai encontrar na escola.
              </p>
              <button onClick={() => { setAvisoDeTela(false); marcarAvisado(programa); setBolhaAberta(true); }}
                className="btn-primary text-sm mt-3">
                Entendi, pode continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
