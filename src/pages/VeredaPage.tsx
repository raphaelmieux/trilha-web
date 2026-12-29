import { useState, lazy, Suspense, type ComponentProps } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CircleAlert, Flag, Lock, HardHat } from 'lucide-react';
import { useFecharAoNavegar } from '../hooks/useFecharAoNavegar';
import { useAoTopo } from '../hooks/useAoTopo';
import { EsqueletoDoPercurso, EsqueletoDePagina } from '../components/ui/Esqueleto';
import { useAuth } from '../context/AuthContext';
import { NOME_DO_TIPO, nomeCompleto } from '../types';
import {
  getVereda, licoesDaVereda, veredasQueFaltamAntes, alternativasQueFaltam,
  type LicaoDeVereda, textoDaOrigem } from '../curriculum/veredas';
import { licaoVencida, percursoVazio } from '../lib/veredas';
import { vencerLicaoDaVereda } from '../lib/vencerLicaoDaVereda';
import { useVeredas } from '../hooks/useVeredas';
import { useCertifications } from '../hooks/useCertifications';
import TeoriaDaVereda from '../components/TeoriaDaVereda';
import TokenDaVereda from '../components/TokenDaVereda';
import ProgressBar from '../components/ui/ProgressBar';
import MarcaDaLicao from '../components/ui/MarcaDaLicao';
import Emblema from '../components/ui/Emblema';
import BotaoDeRequisitos from '../components/ui/BotaoDeRequisitos';
import { MarcaEmTexto } from '../components/ui/BrandMark';
import { proximaDaVereda } from '../lib/continuar';

/*
  Cada laboratório chega quando é aberto, e não com a página. Eles somavam
  mais de seis megabytes de simuladores no pacote de entrada, que toda tela
  baixava antes de desenhar a primeira coisa, a de login e a de verificar
  certificado inclusive: no computador do clube, e no celular, isso se vê.
  Quem espera o pedaço do laboratório é o Suspense do pé deste arquivo, e não
  o do App: o estado da página (a lição aberta) fica de pé enquanto ele chega.
*/
const LaboratorioDeVereda = lazy(() => import('../components/LaboratorioDeVereda'));
const LaboratorioDeBlocos = lazy(() => import('../components/LaboratorioDeBlocos'));
const LaboratorioDeScratch = lazy(() => import('../components/LaboratorioDeScratch'));
const LaboratorioDeAmbiente = lazy(() => import('../components/LaboratorioDeAmbiente'));
const LaboratorioDeTerminal = lazy(() => import('../components/LaboratorioDeTerminal'));
const LaboratorioDoProjetoDePrograma = lazy(() => import('../components/LaboratorioDoProjetoDePrograma'));
const LaboratorioDeDom = lazy(() => import('../components/LaboratorioDeDom'));
const LaboratorioDeTypescript = lazy(() => import('../components/LaboratorioDeTypescript'));
const LaboratorioDeReact = lazy(() => import('../components/LaboratorioDeReact'));
const LaboratorioDeFlutter = lazy(() => import('../components/LaboratorioDeFlutter'));
const LaboratorioDeAndroid = lazy(() => import('../components/LaboratorioDeAndroid'));
const LaboratorioDeXcode = lazy(() => import('../components/LaboratorioDeXcode'));
const LaboratorioDoProjetoMobile = lazy(() => import('../components/LaboratorioDoProjetoMobile'));
const LaboratorioDeHospedagem = lazy(() => import('../components/LaboratorioDeHospedagem'));
const LaboratorioDeServidor = lazy(() => import('../components/LaboratorioDeServidor'));
const LaboratorioDeDotnet = lazy(() => import('../components/LaboratorioDeDotnet'));
const LaboratorioDeJava = lazy(() => import('../components/LaboratorioDeJava'));
const LaboratorioDeC = lazy(() => import('../components/LaboratorioDeC'));
const LaboratorioDeCpp = lazy(() => import('../components/LaboratorioDeCpp'));
const LaboratorioDeGo = lazy(() => import('../components/LaboratorioDeGo'));
const LaboratorioDeRust = lazy(() => import('../components/LaboratorioDeRust'));
const LaboratorioDeBash = lazy(() => import('../components/LaboratorioDeBash'));
const LaboratorioDeDocker = lazy(() => import('../components/LaboratorioDeDocker'));
const LaboratorioDeImplantacao = lazy(() => import('../components/LaboratorioDeImplantacao'));
const LaboratorioDeCaderno = lazy(() => import('../components/LaboratorioDeCaderno'));
const LaboratorioDeR = lazy(() => import('../components/LaboratorioDeR'));
const LaboratorioDoProjetoDeInterface = lazy(() => import('../components/LaboratorioDoProjetoDeInterface'));
const LaboratorioDeExplorador = lazy(() => import('../components/LaboratorioDeExplorador'));
const LaboratorioDePlanilha = lazy(() => import('../components/LaboratorioDePlanilha'));
const LaboratorioDePdf = lazy(() => import('../components/LaboratorioDePdf'));
const LaboratorioDeContas = lazy(() => import('../components/LaboratorioDeContas'));
const LaboratorioDaNuvem = lazy(() => import('../components/LaboratorioDaNuvem'));
const LaboratorioDeComunicacao = lazy(() => import('../components/LaboratorioDeComunicacao'));
const LaboratorioDeDados = lazy(() => import('../components/LaboratorioDeDados'));
const LaboratorioDaAnalise = lazy(() => import('../components/LaboratorioDaAnalise'));
const LaboratorioDeApresentacao = lazy(() => import('../components/LaboratorioDeApresentacao'));
const LaboratorioDoProjeto = lazy(() => import('../components/LaboratorioDoProjeto'));
const LaboratorioDoProjetoDeDados = lazy(() => import('../components/LaboratorioDoProjetoDeDados'));
const LaboratorioDeDesign = lazy(() => import('../components/LaboratorioDeDesign'));
const LaboratorioVetorial = lazy(() => import('../components/LaboratorioVetorial'));
const LaboratorioDeFoto = lazy(() => import('../components/LaboratorioDeFoto'));
const LaboratorioDeIdentidade = lazy(() => import('../components/LaboratorioDeIdentidade'));
const LaboratorioDeDiagramacao = lazy(() => import('../components/LaboratorioDeDiagramacao'));
const LaboratorioDoProjetoDeDesign = lazy(() => import('../components/LaboratorioDoProjetoDeDesign'));
const LaboratorioDaEstatistica = lazy(() => import('../components/LaboratorioDaEstatistica'));
const LaboratorioDeWord = lazy(() => import('../components/LaboratorioDeWord'));
const LaboratorioDaCircular = lazy(() => import('../components/LaboratorioDaCircular'));
const LaboratorioDoRelatorio = lazy(() => import('../components/LaboratorioDoRelatorio'));
const LaboratorioDoRelatorioAnual = lazy(() => import('../components/LaboratorioDoRelatorioAnual'));
const LaboratorioDaRevisao = lazy(() => import('../components/LaboratorioDaRevisao'));
const LaboratorioDaEntrega = lazy(() => import('../components/LaboratorioDaEntrega'));
const LaboratorioDePython = lazy(() => import('../components/LaboratorioDePython'));
const LaboratorioDeDart = lazy(() => import('../components/LaboratorioDeDart'));
const LaboratorioDeJavascript = lazy(() => import('../components/LaboratorioDeJavascript'));
const LaboratorioDeBanco = lazy(() => import('../components/LaboratorioDeBanco'));
const RedacaoGuiadaLab = lazy(() => import('../labs/RedacaoGuiadaLab'));
/*
  Os dois projetos em que a pessoa escolhe a linguagem pedem, além da tela, a
  lista das linguagens que as veredas concluídas liberam. Essa lista mora nas
  metas do projeto, que importam os motores das cinco linguagens: importada
  aqui, ela traria para esta página tudo o que o lazy acima deixa de fora. O
  pedaço do laboratório leva as duas coisas juntas, e a página só passa
  `concluida`.
*/
type Concluida = { concluida: (id: string) => boolean };
type PropsDoServidor = ComponentProps<typeof import('../components/LaboratorioDoProjetoDeServidor')['default']>;
type PropsDoSistema = ComponentProps<typeof import('../components/LaboratorioDoProjetoDeSistema')['default']>;
const LaboratorioDoProjetoDeServidor = lazy(async () => {
  const [{ default: Laboratorio }, { linguagensLiberadas }] = await Promise.all([
    import('../components/LaboratorioDoProjetoDeServidor'),
    import('../labs/metasDaCcBe006'),
  ]);
  function ComLinguagens({ concluida, ...props }: Omit<PropsDoServidor, 'liberadas'> & Concluida) {
    return <Laboratorio {...props} liberadas={linguagensLiberadas(concluida)} />;
  }
  return { default: ComLinguagens };
});
const LaboratorioDoProjetoDeSistema = lazy(async () => {
  const [{ default: Laboratorio }, { linguagensDoSistemaLiberadas }] = await Promise.all([
    import('../components/LaboratorioDoProjetoDeSistema'),
    import('../labs/metasDaCcSi005'),
  ]);
  function ComLinguagens({ concluida, ...props }: Omit<PropsDoSistema, 'liberadas'> & Concluida) {
    return <Laboratorio {...props} liberadas={linguagensDoSistemaLiberadas(concluida)} />;
  }
  return { default: ComLinguagens };
});

/*
 * A tela de uma vereda.
 *
 * Tem a forma da tela de uma trilha: módulos em ordem, cada um com as lições
 * dentro, e o progresso em cima. É de propósito — o desbravador já sabe
 * percorrer uma trilha aqui, e inventar uma segunda gramática de percurso só
 * para o material curto seria pedir que ele aprendesse duas.
 *
 * O que ela não tem é o peso: nenhum percentual de especialidade se move, e
 * nada disto vira requisito. A lição aberta ocupa a tela inteira — teoria no
 * leitor, laboratório no editor — e voltar recarrega o percurso, que é como a
 * lista se repinta sem recarregar a página.
 */
function Conteudo() {
  const { code } = useParams();
  const { profile } = useAuth();
  const vereda = getVereda(code);
  const { percursoDe, concluida, recarregar, carregando } = useVeredas(profile?.id);
  const {
    certifications, getByCurriculum,
    loading: carregandoTokens, refresh: recarregarCertificados,
  } = useCertifications(profile?.id);
  /*
    A lição pode chegar aberta pelo endereço — `?licao=<id>`.

    É a porta do "Continue aprendendo", no painel: o cartão diz qual é a
    próxima lição, e levar a pessoa à lista de lições para ela procurar de novo
    a que acabou de ler no cartão seria o caminho que o cartão existe para
    encurtar. Só a montagem lê o parâmetro; depois a lição volta a abrir e
    fechar por estado, como sempre.
  */
  const [busca, setBusca] = useSearchParams();
  const [aberta, setAberta] = useState<string | null>(() => busca.get('licao'));

  const fechar = async () => {
    setAberta(null);
    /* Sai do endereço ao fechar, senão recarregar a página reabriria a lição
       de que a pessoa acabou de sair. Trocar a busca é uma navegação, e o
       `useFecharAoNavegar` chama isto de novo — a segunda vez acha tudo
       fechado e só relê o percurso. */
    if (busca.has('licao')) setBusca({}, { replace: true });
    await recarregar();
  };

  /*
    Sair da lição pelo menu.

    "Vereda Atual" aponta para esta mesma página — a lição da vereda não tem
    endereço próprio, abre aqui dentro por estado. Sem isto o clique não fazia
    nada: o React Router chegava ao endereço em que já estava e não havia rota a
    trocar. Ver `useFecharAoNavegar`.
  */
  useFecharAoNavegar(() => { if (aberta !== null) void fechar(); });

  /*
    Abrir e fechar uma lição é trocar de tela, e a tela nova começa no topo.

    A lição não tem endereço próprio — abre por estado aqui dentro —, então o
    `AoTopoAoNavegar` do `App`, que olha o caminho, não via nem a entrada nem a
    saída. Quem terminava uma teoria lida até o fim e voltava caía na lista da
    vereda rolada até a metade, com o título e o progresso acima da dobra; e
    quem abria uma lição do pé da lista entrava nela pela metade.
  */
  useAoTopo(aberta);

  /*
    E a vereda aparece inteira, ou não aparece.

    Enquanto o percurso e os certificados não voltam, a lista desenhava toda
    lição por fazer, o percentual em "—" e nenhum Token.Web(), e depois trocava
    tudo de uma vez — quem já tinha vencido metade via a vereda zerada por um
    instante. A lição aberta pelo endereço espera junto: o que ela grava ao ser
    vencida parte do percurso que ainda não chegou.
  */
  const esperando = !!vereda && !vereda.emConstrucao && !!profile?.id && (carregando || carregandoTokens);
  if (esperando) return <EsqueletoDoPercurso rotulo="Abrindo a vereda..." />;

  if (!vereda) {
    return (
      <div className="card p-8 text-center">
        <CircleAlert className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--color-text-faint)' }} />
        <h1 className="text-xl font-bold mb-2">Vereda não encontrada</h1>
        <p className="mb-5" style={{ color: 'var(--color-text-muted)' }}>
          O endereço aponta para uma vereda que não existe.
        </p>
        <Link to="/" className="btn-primary">Voltar ao Início</Link>
      </div>
    );
  }

  /*
    A vereda anunciada não abre, nem pelo endereço.

    O cartão do painel não leva aqui — ele é cinza e sem link —, mas o endereço
    é adivinhável, e uma vereda sem lição abria uma página de progresso 0 de 0,
    sem nada para fazer. É a mesma guarda que a trilha já tinha; a vereda ficou
    sem ela quando a tela nasceu, e com trinta e uma anunciadas isso passou a
    ser trinta e uma páginas vazias acessíveis a quem digitar o código.
  */
  if (vereda.emConstrucao) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <HardHat className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-secondary)' }} />
        <h1 className="text-xl font-bold mb-2">Esta vereda ainda está em construção</h1>
        <p style={{ color: 'var(--color-text-dim)' }}>
          Estamos preparando as lições. Ela abre no painel assim que ficar pronta.
        </p>
        <div className="flex justify-center mt-4">
          <BotaoDeRequisitos percurso={vereda} />
        </div>
        <Link to="/" className="btn-primary mt-6 inline-flex">Voltar ao Início</Link>
      </div>
    );
  }

  /*
    A vereda com pré-requisito não abre antes dele, nem pelo endereço.

    É a mesma guarda da trilha, e pela mesma razão: o cartão do painel já vem
    bloqueado, mas o endereço é adivinhável. A arte fica à vista, apagada e com
    o cadeado no aro — o prêmio continua sendo a razão de destravá-la.
  */
  const faltamAntes = veredasQueFaltamAntes(vereda, concluida);
  const umaDestas = alternativasQueFaltam(vereda, concluida);
  if (faltamAntes.length > 0 || umaDestas.length > 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="flex justify-center mb-4">
          <Emblema code={vereda.code} status="bloqueado" size={96} />
        </div>
        <h1 className="text-2xl font-bold mb-2">{nomeCompleto(vereda)} está bloqueada</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-dim)' }}>
          Conclua {[
            ...faltamAntes.map(v => nomeCompleto(v)),
            ...(umaDestas.length ? [`uma destas: ${umaDestas.map(v => nomeCompleto(v)).join(', ')}`] : []),
          ].join(' e ')} para abrir esta vereda.
          {faltamAntes.length === 1 && umaDestas.length === 0 && ' Esta aqui continua de onde aquela parou.'}
        </p>
        {/* Um botão por vereda que falta: com três exigências, um botão só
            esconderia duas delas atrás do nome da primeira. */}
        <div className="flex flex-wrap gap-2 justify-center">
          {[...faltamAntes, ...umaDestas].map(v => (
            <Link key={v.id} to={`/vereda/${v.code}`} className={umaDestas.includes(v) ? 'btn-secondary' : 'btn-primary'}>
              Ir para {nomeCompleto(v)}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const feito = percursoDe(vereda.id);
  const licoes = licoesDaVereda(vereda);
  const vencidas = licoes.filter(l => licaoVencida(l, feito)).length;
  const percentual = licoes.length ? Math.round((vencidas / licoes.length) * 100) : 0;

  const licaoAberta = licoes.find(l => l.id === aberta);

  /* Uma gravação só para os dois tipos: a lição diz qual evento é dela. */
  const vencer = async (nota?: { score: number; total: number }) => {
    if (!profile?.id || !licaoAberta) return;
    await vencerLicaoDaVereda(profile.id, vereda, licaoAberta, feito ?? percursoVazio(), nota);
  };

  if (licaoAberta?.tipo === 'teoria' && profile?.id) {
    return <TeoriaDaVereda vereda={vereda} licao={licaoAberta} aoVencer={vencer} aoSair={fechar} />;
  }

  /*
    A redação é o laboratório de redação guiada da plataforma, o mesmo da AP034
    e da AP041 — e não uma tela nova. `aoVencer` é o que muda: a vereda grava um
    evento de percurso, e não requisito nem matrícula, que ela não tem.

    `roteiro` é a chave em ROTEIROS, e vai no lugar do código da trilha porque é
    por ela que o laboratório acha as perguntas — e é a mesma chave que o
    servidor usa para achar os fatos.
  */
  if (licaoAberta?.tipo === 'redacao' && profile?.id) {
    return (
      <RedacaoGuiadaLab
        specialtyCode={licaoAberta.roteiro}
        lessonCode={`${vereda.id}:${licaoAberta.id}`}
        lessonTitle={licaoAberta.titulo}
        requirementCodes={[]}
        userId={profile.id}
        aoVencer={async () => { await vencer(); await fechar(); }}
      />
    );
  }

  /*
    O computador simulado não passa pelo editor.

    Ele não tem arquivo nem linguagem: o que se confere é um computador — o que
    foi baixado, o que foi instalado, com que nome o arquivo foi salvo e se o
    programa rodou pelo prompt. Por isso é um tipo de lição, e não uma linguagem
    a mais do laboratório de texto.
  */
  if (licaoAberta?.tipo === 'ambiente' && profile?.id) {
    return (
      <LaboratorioDeAmbiente vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    O terminal também não passa pelo editor.

    Não há arquivo para escrever nem linguagem para realçar: o que se confere é
    onde a pessoa está, o que existe em disco e o que o repositório registrou.
  */
  if (licaoAberta?.tipo === 'terminal' && profile?.id) {
    return (
      <LaboratorioDeTerminal vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    O Explorador também não passa pelo editor.

    Não há arquivo para escrever nem linguagem para realçar: o que se confere é
    o disco — que pastas existem, o que está dentro delas, o que foi para a
    Lixeira e voltou, o que chegou inteiro no pen drive.
  */
  if (licaoAberta?.tipo === 'explorador' && profile?.id) {
    return (
      <LaboratorioDeExplorador vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    O editor de texto também não passa pelo editor de código.

    Não há arquivo para escrever nem linguagem para realçar: o que se confere é
    o **documento** — que estilo cada parágrafo carrega, se sobrou formatação
    direta por cima, o que a definição de um estilo passou a dizer, e se o
    sumário está em dia com os títulos.
  */
  if (licaoAberta?.tipo === 'word' && profile?.id) {
    /*
      Qual deles abre sai do `documento` da lição, e não do id dela: o id é do
      módulo, e amarrar a tela a ele faria cada laboratório de Word novo pedir
      um `if` aqui em vez de um campo no currículo.

      E é uma tabela, e não uma escada de ternários. Com dois documentos o
      ternário funcionava; com três, o `else` passa a ser "todo o resto", e um
      documento novo cairia calado no laboratório do módulo 1 — o desbravador
      abriria a lição certa e encontraria o documento errado. A tabela é
      `Record` sobre a união, então o documento novo não compila até ter
      tela: é a mesma decisão do `switch` exaustivo das travas da vereda.
    */
    const TELA_DO_DOCUMENTO: Record<
      Extract<LicaoDeVereda, { tipo: 'word' }>['documento'],
      typeof LaboratorioDeWord
    > = {
      oficio: LaboratorioDeWord,
      circular: LaboratorioDaCircular,
      relatorio: LaboratorioDoRelatorio,
      anual: LaboratorioDoRelatorioAnual,
      revisao: LaboratorioDaRevisao,
      entrega: LaboratorioDaEntrega,
    };
    const Tela = TELA_DO_DOCUMENTO[licaoAberta.documento];
    return (
      <Tela vereda={vereda} licao={licaoAberta} aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    A planilha também não passa pelo editor de código.

    Não há arquivo para escrever nem linguagem para realçar: o que se confere é
    a **pasta de trabalho** — que fórmula foi escrita em que célula, o que a
    regra de formatação condicional acendeu, se a linha inteira viajou junto na
    ordenação, e se o total se refaz quando um dado muda.

    As sete lições abrem a mesma tela: o que muda entre elas é de que estado da
    pasta se parte e o que se cobra, e quem diz isso é o `caderno` da lição.
    Sete componentes seriam sete Excel, que é o defeito dos dois "Word".
  */
  if (licaoAberta?.tipo === 'planilha' && profile?.id) {
    return (
      <LaboratorioDePlanilha vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    O leitor de PDF também não passa pelo editor de código.

    Não há arquivo para escrever nem linguagem para realçar: o que se confere é
    a **pasta do clube** — que PDFs existem nela, se o texto foi reconhecido
    antes ou depois de reduzir, que campos do formulário foram preenchidos, e o
    que a assinatura respondeu quando alguém mexeu no documento.

    As sete lições abrem a mesma tela: o que muda entre elas é de que estado da
    pasta se parte e o que se cobra, e quem diz isso é a `pasta` da lição. Sete
    componentes seriam sete leitores de PDF, que é o defeito dos dois "Word".
  */
  if (licaoAberta?.tipo === 'pdf' && profile?.id) {
    return (
      <LaboratorioDePdf vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES005 é a primeira com três programas na mesma vereda.

    Cofre de senhas, página de configurações da conta e correio — e o que se
    confere não é um arquivo: é o estado de cada um deles. Quem diz em qual
    dos três a lição acontece é `LICOES_DA_CC_ES005`, e o componente despacha
    por `switch` exaustivo, com `never` no `default`.

    Um `tipo` por programa daria três tipos quase iguais aqui; o que muda entre
    eles não é o que a lição é, e sim em qual janela ela abre.
  */
  if (licaoAberta?.tipo === 'contas' && profile?.id) {
    return (
      <LaboratorioDeContas vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES006 abre um programa só, em duas telas.

    A lista de arquivos e o editor de documento são duas telas do mesmo
    serviço de nuvem, como a tela inicial e o documento são duas telas do
    leitor de PDF — e quase toda lição começa numa e termina na outra. Dois
    tipos aqui diriam que são dois programas, e a lição teria de escolher.

    Quem diz de que estado da nuvem cada uma parte e que arquivo ela abre é
    `LICOES_DA_CC_ES006`, num `Record` sobre a união: a décima não compila até
    alguém responder as duas coisas.
  */
  if (licaoAberta?.tipo === 'nuvem' && profile?.id) {
    return (
      <LaboratorioDaNuvem vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES007 abre três programas, com um contexto só.

    Correio, calendário e sala de reunião. A CC-ES005 também abre três, e a
    diferença é que aqui eles se atravessam: a reunião se agenda no
    calendário, e quem não respondeu ao convite se cobra por mensagem. Três
    contextos separados obrigariam cada lição a escolher um programa e ficar
    nele, que não é como um clube trabalha.

    Quem diz em qual dos três a lição acontece é `LICOES_DA_CC_ES007`, e o
    componente despacha por `switch` exaustivo com `never` no `default`.
  */
  if (licaoAberta?.tipo === 'comunicacao' && profile?.id) {
    return (
      <LaboratorioDeComunicacao vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES008 abre quatro telas, e a lição começa em uma delas.

    Construtor de formulários, planilha, editor de texto simples e a tela da
    plataforma do módulo 8 — que é da plataforma justamente porque classificar
    um dado como pessoal não é gesto que o Forms nem o Excel tenham, e
    inventá-lo dentro da janela seria pôr coisa nossa dentro do programa
    imitado.

    Onde a lição **começa** e onde ela **acaba** não são a mesma coisa aqui: o
    módulo 6 parte da planilha, exporta o CSV e termina no editor, que é onde
    se vê o que o arquivo de fato é. Por isso `LICOES_DA_CC_ES008` diz o
    programa de partida, e o componente guarda a tela de agora.
  */
  if (licaoAberta?.tipo === 'dados' && profile?.id) {
    return (
      <LaboratorioDeDados vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES009 abre duas telas: a planilha e o caderno da análise.

    A planilha é o Excel de sempre, com a base numa aba e os cálculos na
    outra. O caderno é da plataforma, e existe porque sete das dez lições
    terminam numa coisa que o Excel não tem onde guardar — dizer em qual
    coluna a média descreve mal, julgar um valor de ponta, escrever por que
    aquele gráfico responde àquela pergunta. Desenhar um botão desses dentro
    da faixa seria pôr coisa nossa dentro do programa imitado, que é o
    contrário do que a moldura existe para fazer: é a razão pela qual o módulo
    1 e os módulos 10 e 11 são tela da plataforma inteira, como o módulo 8 da
    CC-ES008.
  */
  if (licaoAberta?.tipo === 'analise' && profile?.id) {
    return (
      <LaboratorioDaAnalise vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES010 abre as mesmas duas telas, com outro conteúdo.

    A planilha é a mesma janela e o caderno é o mesmo caderno — as peças dele
    saíram de `LaboratorioDaAnalise` para `labs/caderno.tsx` justamente por
    isso. O que muda são as metas, o contexto e o registro de lições, e é por
    isso que o tipo é outro: uma união dos dois obrigaria cada leitor a
    lembrar de qual vereda aquela lição é.
  */
  if (licaoAberta?.tipo === 'estatistica' && profile?.id) {
    return (
      <LaboratorioDaEstatistica vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES011 abre o PowerPoint, e numa lição a planilha ao lado.

    Dez lições, uma apresentação: `licao` diz de que estado dela se parte, que é
    o campo `documento` da CC-ES002 e o `caderno` da CC-ES003. Três delas abrem
    também o caderno da plataforma — classificar os três erros, justificar cada
    corte e escrever a abertura da fala não são gestos que o PowerPoint tenha.
  */
  if (licaoAberta?.tipo === 'apresentacao' && profile?.id) {
    return (
      <LaboratorioDeApresentacao vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /*
    E a CC-ES012 abre **seis** programas, um por lição: o Word, o Excel, o
    construtor de formulários, o PowerPoint, o leitor de PDF e a nuvem — mais
    duas telas da plataforma, para a proposta e para a demonstração.

    Quem escolhe a superfície é o `Record` de `LaboratorioDoProjeto`, e não um
    `if` por programa aqui: a décima primeira lição não compila até alguém dizer
    em que tela ela abre.
  */
  if (licaoAberta?.tipo === 'projeto' && profile?.id) {
    return (
      <LaboratorioDoProjeto vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-ES013 pelo mesmo caminho: a planilha, a nuvem e a tela da
     plataforma, e quem escolhe é o `Record` de `LaboratorioDoProjetoDeDados`. */
  if (licaoAberta?.tipo === 'projeto-de-dados' && profile?.id) {
    return (
      <LaboratorioDoProjetoDeDados vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-DG001: o editor de design e a tela de análise, e quem escolhe é o
     registro de `LaboratorioDeDesign`. */
  if (licaoAberta?.tipo === 'design' && profile?.id) {
    return (
      <LaboratorioDeDesign vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-DG002: o mesmo editor, com a pasta de arquivos e o editor de texto. */
  if (licaoAberta?.tipo === 'vetorial' && profile?.id) {
    return (
      <LaboratorioVetorial vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-DG003: o editor de foto. */
  if (licaoAberta?.tipo === 'foto' && profile?.id) {
    return (
      <LaboratorioDeFoto vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  if (licaoAberta?.tipo === 'diagramacao' && profile?.id) {
    return (
      <LaboratorioDeDiagramacao vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  if (licaoAberta?.tipo === 'projeto-de-design' && profile?.id) {
    return (
      <LaboratorioDoProjetoDeDesign vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC005: o editor de banco e o modelador de tabelas. O módulo 9 é o
     laboratório de Python, com o banco na pasta, e passa pelo caminho dele. */
  if (licaoAberta?.tipo === 'banco' && profile?.id) {
    return (
      <LaboratorioDeBanco vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC006: a proposta, o diário de bordo e o roteiro da apresentação. As
     outras lições dela são de Python e de terminal, e passam pelo caminho delas. */
  if (licaoAberta?.tipo === 'projeto-de-programa' && profile?.id) {
    return (
      <LaboratorioDoProjetoDePrograma vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-FE004: a página viva, com as ferramentas do navegador. */
  if (licaoAberta?.tipo === 'typescript' && profile?.id) {
    return (
      <LaboratorioDeTypescript vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  /* A CC-FE007: a proposta e o roteiro da apresentação, no caderno. */
  if (licaoAberta?.tipo === 'projeto-de-interface' && profile?.id) {
    return (
      <LaboratorioDoProjetoDeInterface vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-FE007: o site do repositório, a esteira e o site publicado. */
  if (licaoAberta?.tipo === 'hospedagem' && profile?.id) {
    return (
      <LaboratorioDeHospedagem vereda={vereda} licao={licaoAberta} aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-BE001: o editor, o terminal com npm e node, e o cliente de testes. */
  if (licaoAberta?.tipo === 'servidor' && profile?.id) {
    return (
      <LaboratorioDeServidor vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-BE002: o editor, o terminal do dotnet e, no servidor, o cliente de testes. */
  if (licaoAberta?.tipo === 'dotnet' && profile?.id) {
    return (
      <LaboratorioDeDotnet vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-BE003: o editor e o terminal do JDK, ou do Maven. */
  if (licaoAberta?.tipo === 'java' && profile?.id) {
    return (
      <LaboratorioDeJava vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-SI001: o editor e o terminal do gcc, do ./clube e do Valgrind. */
  if (licaoAberta?.tipo === 'c' && profile?.id) {
    return (
      <LaboratorioDeC vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-SI002: a mesma tela, com o g++. */
  if (licaoAberta?.tipo === 'cpp' && profile?.id) {
    return (
      <LaboratorioDeCpp vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-SI003: o editor e o terminal do Go — go mod init, go build, go run e o binário; o projeto pergunta antes a modalidade. */
  if (licaoAberta?.tipo === 'go' && profile?.id) {
    return (
      <LaboratorioDeGo vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-SI004: o editor e o terminal do Rust — cargo init, cargo check, cargo build, cargo run e o executável. */
  if (licaoAberta?.tipo === 'rust' && profile?.id) {
    return (
      <LaboratorioDeRust vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-IE001: o terminal do bash sobre o computador do clube, com o editor de scripts e, para o cron, o relógio. */
  if (licaoAberta?.tipo === 'bash' && profile?.id) {
    return (
      <LaboratorioDeBash vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-IE002: o terminal com o Docker, a pasta do projeto e o que o daemon tem. */
  if (licaoAberta?.tipo === 'docker' && profile?.id) {
    return (
      <LaboratorioDeDocker vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-IE003: o terminal de casa que entra no servidor, e os painéis do provedor, do domínio e do GitHub. */
  if (licaoAberta?.tipo === 'implantacao' && profile?.id) {
    return (
      <LaboratorioDeImplantacao vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-BE004: o caderno do Jupyter, com o pandas de verdade e os dados do IBGE. */
  if (licaoAberta?.tipo === 'caderno' && profile?.id) {
    return (
      <LaboratorioDeCaderno vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-BE006: a pessoa escolhe a linguagem — entre as das veredas que
     concluiu —, e abre o laboratório dela com a lição da modalidade. */
  if (licaoAberta?.tipo === 'servidor-projeto' && profile?.id) {
    return (
      <LaboratorioDoProjetoDeServidor vereda={vereda} licao={licaoAberta} userId={profile.id}
        concluida={concluida} aoVencer={vencer} aoSair={fechar} />
    );
  }
  /* A CC-SI005: a pessoa escolhe a linguagem — entre as das veredas que
     concluiu —, e abre a busca nela. */
  if (licaoAberta?.tipo === 'sistema-projeto' && profile?.id) {
    return (
      <LaboratorioDoProjetoDeSistema vereda={vereda} licao={licaoAberta} userId={profile.id}
        concluida={concluida} aoVencer={vencer} aoSair={fechar} />
    );
  }
  /* A CC-BE005: o RStudio, com o R de verdade e os dados do IBGE. */
  if (licaoAberta?.tipo === 'rstudio' && profile?.id) {
    return (
      <LaboratorioDeR vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A CC-FE006: o projeto do Vite, com a página de React rodando ao lado. */
  /* A CC-MB005: a pessoa escolhe a plataforma, e abre o laboratório dela com o projeto da vereda. */
  if (licaoAberta?.tipo === 'mobile' && profile?.id) {
    return (
      <LaboratorioDoProjetoMobile vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  /* A CC-MB004: o terminal do swiftc, ou o Xcode com o simulador de iPhone. */
  if (licaoAberta?.tipo === 'swift' && profile?.id) {
    return (
      <LaboratorioDeXcode vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  /* A CC-MB003: o Android Studio, com o emulador e o Logcat. */
  if (licaoAberta?.tipo === 'android' && profile?.id) {
    return (
      <LaboratorioDeAndroid vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  if (licaoAberta?.tipo === 'flutter' && profile?.id) {
    return (
      <LaboratorioDeFlutter vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  if (licaoAberta?.tipo === 'react' && profile?.id) {
    return (
      <LaboratorioDeReact vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }
  if (licaoAberta?.tipo === 'dom' && profile?.id) {
    return (
      <LaboratorioDeDom vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  if (licaoAberta?.tipo === 'identidade' && profile?.id) {
    return (
      <LaboratorioDeIdentidade vereda={vereda} licao={licaoAberta}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  if (licaoAberta?.tipo === 'laboratorio' && profile?.id) {
    /*
      Blocos não é uma linguagem a mais do editor de código — é outro editor.

      HTML e CSS são texto, e por isso dividem a mesma IDE: muda o realce e o
      validador, o resto é o mesmo. Blocos não tem texto para realçar nem
      arquivo para escrever; tem paleta, palco e árvore. Enfiá-lo no editor de
      código pediria um `<textarea>` que ninguém digita, e a lateral de
      arquivos de um projeto sem arquivo.
    */
    /*
      Scratch é o Scratch de verdade, embutido.

      Foi a decisão que trocou a licença da plataforma inteira para AGPL: o
      editor do MIT é AGPL, e embutir código AGPL contamina o que o embute. A
      alternativa era um `<iframe>` para o site deles — e ali o editor é caixa
      fechada, sem `toJSON()`, o que faria a lição cair em "clicou em salvar,
      então passou". O laboratório existe para conferir o que foi montado.

      `LaboratorioDeBlocos` continua no repositório como reserva. Ele não é
      código morto por descuido: é o que volta se o Scratch embutido se mostrar
      pesado demais para o computador do clube, e a lição não precisa mudar
      para trocar de um para o outro — os dois cobram os mesmos dez ids.
    */
    if (licaoAberta.linguagem === 'scratch') {
      return (
        <LaboratorioDeScratch vereda={vereda} licao={licaoAberta} userId={profile.id}
          aoVencer={vencer} aoSair={fechar} />
      );
    }
    if (licaoAberta.linguagem === 'blocos') {
      return (
        <LaboratorioDeBlocos vereda={vereda} licao={licaoAberta} userId={profile.id}
          aoVencer={vencer} aoSair={fechar} />
      );
    }
    /*
      Python usa o mesmo arranjo de editor, e mesmo assim é outra tela.

      Em HTML e CSS a verificação é síncrona: o texto muda e a lista se
      repinta. Saber se um programa Python roda exige rodá-lo — leva tempo,
      acontece noutra thread e pode não terminar. A lista passa a mostrar a
      última execução, e não o texto de agora, e isso muda a tela toda.
    */
    if (licaoAberta.linguagem === 'python') {
      return (
        <LaboratorioDePython vereda={vereda} licao={licaoAberta} userId={profile.id}
          aoVencer={vencer} aoSair={fechar} />
      );
    }
    /* JavaScript pela mesma razão do Python: rodar é a verificação, e o
       painel da direita é um terminal com `node`. */
    if (licaoAberta.linguagem === 'javascript') {
      return (
        <LaboratorioDeJavascript vereda={vereda} licao={licaoAberta} userId={profile.id}
          aoVencer={vencer} aoSair={fechar} />
      );
    }
    /* Dart também: rodar é a verificação, com o compilador na frente. */
    if (licaoAberta.linguagem === 'dart') {
      return (
        <LaboratorioDeDart vereda={vereda} licao={licaoAberta} userId={profile.id}
          aoVencer={vencer} aoSair={fechar} />
      );
    }
    return (
      <LaboratorioDeVereda vereda={vereda} licao={licaoAberta} userId={profile.id}
        aoVencer={vencer} aoSair={fechar} />
    );
  }

  /* A próxima lição, pela mesma conta do cartão do painel. Com tudo vencido
     não há próxima, e a linha inteira aparece andada. */
  const proxima = proximaDaVereda(vereda, feito);
  const atual = proxima ? vereda.modulos.findIndex(m => m.licoes.some(l => l.id === proxima.id)) : -1;
  const tudoVencido = licoes.length > 0 && vencidas === licoes.length;

  const Licao = ({ licao }: { licao: LicaoDeVereda }) => {
    const pronta = licaoVencida(licao, feito);
    const eAProxima = proxima?.id === licao.id;
    /* Sem conta, a vereda se lê mas não se grava — e um laboratório que não
       registra nada não é lição, é rascunho. Melhor dizer isso do que deixar
       a pessoa fazer tudo e descobrir depois. */
    const semConta = !profile?.id;
    const borda = eAProxima ? 'var(--color-primary)'
      : pronta ? 'var(--color-success-a20)' : 'var(--color-border)';

    return (
      <button
        onClick={() => !semConta && setAberta(licao.id)}
        disabled={semConta}
        aria-current={eAProxima ? 'step' : undefined}
        className="w-full text-left p-3 rounded-md flex items-center gap-3 transition disabled:opacity-60"
        style={{
          backgroundColor: pronta ? 'var(--color-success-a10)' : 'var(--color-bg-input)',
          border: `1px solid ${borda}`,
        }}>
        {/* A mesma marca da trilha: o ícone diz o tipo, o disco diz o estado. */}
        <MarcaDaLicao tipo={licao.tipo === 'teoria' ? 'theory' : 'lab'} feita={pronta} />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-sm" style={{ color: 'var(--color-text)' }}>{licao.titulo}</span>
          <span className="block text-xs mt-0.5" style={{ color: 'var(--color-text-dim)' }}>
            {NOME_DO_TIPO[licao.tipo === 'teoria' ? 'theory' : 'lab']} · {licao.resumo}
          </span>
        </span>
        {semConta
          ? <Lock className="w-4 h-4 flex-none" style={{ color: 'var(--color-text-faint)' }} />
          /* No celular o rótulo não cabe ao lado da lição; ali a borda
             vermelha diz qual é, e o leitor de tela ouve o `aria-current`. */
          : eAProxima && (
            <span className="placa-continuar" aria-hidden="true">
              {vencidas === 0 ? 'Começar' : 'Continuar'}
            </span>
          )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/*
        O emblema encabeça a página, como na trilha.

        Ele não estava aqui, e a vereda abria só com o nome — enquanto o cartão
        que trouxe a pessoa até aqui mostrava a medalha. O disco da vereda e a
        elipse da trilha saem do mesmo `Emblema`, que lê a forma da própria arte:
        o que se reencontra ao entrar é o que se viu no painel.

        O caminho de volta sobe para a linha de cima: com a medalha ao lado do
        título, "Início" no meio da mesma linha empurrava o nome para longe dela.
      */}
      <div className="space-y-3">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm"
          style={{ color: 'var(--color-text-muted)' }}>
          <ArrowLeft className="w-4 h-4" /> Início
        </Link>
        <div className="flex items-center gap-4">
          <Emblema
            code={vereda.code}
            status={
              getByCurriculum(vereda.code) ? 'certificado'
                : licoes.length > 0 && vencidas === licoes.length ? 'concluido'
                : 'em-andamento'
            }
            size={88}
          />
          <div className="min-w-0 space-y-2">
            <div>
              <h1 className="text-2xl font-bold">{nomeCompleto(vereda)}</h1>
              <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>{vereda.description}</p>
            </div>
            <BotaoDeRequisitos percurso={vereda} />
          </div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-sm mb-1">
          <span style={{ color: 'var(--color-text-muted)' }}>
            Progresso
            <span className="ml-2" style={{ color: 'var(--color-text-dim)' }}>
              · {vencidas} de {licoes.length} lições
            </span>
          </span>
          <span className="font-semibold"
            style={{ color: percentual === 100 ? 'var(--color-success)' : 'var(--color-primary-hover)' }}>
            {carregando ? '—' : `${percentual}%`}
          </span>
        </div>
        <ProgressBar percent={percentual} />
        {/* Dito na tela, e não só no relatório: quem percorre uma vereda
            precisa saber, antes de começar, que ela não move a trilha. */}
        <p className="text-xs mt-2" style={{ color: 'var(--color-text-faint)' }}>
          {vereda.origem && `Saiu ${textoDaOrigem(vereda.origem)}. `}Não conta no
          percentual de nenhuma especialidade — é bônus, e rende insígnia ao terminar.
        </p>
      </div>

      {/* Concluída: o certificado. Depois do progresso e antes dos módulos, que
          é onde a conquista fica à vista sem empurrar a lista para baixo. */}
      {profile?.id && licoes.length > 0 && vencidas === licoes.length && !carregandoTokens && (
        /*
          Só depois de saber o que a pessoa já tem.

          O cartão emite sozinho ao aparecer, e enquanto a lista de certificados
          carrega ela está vazia — montá-lo antes disso pediria um Token.Web()
          para quem já tem o dela. Aqui o cartão só existe quando a resposta
          sobre o que existe já chegou.
        */
        <TokenDaVereda
          vereda={vereda}
          userId={profile.id}
          /* De qualquer estado, e não só o ativo: ver `TokenDaVereda`. */
          tokens={certifications.filter(c => c.curriculum_code === vereda.code)}
          aoEmitir={recarregarCertificados}
        />
      )}

      {/*
        Os módulos como placas de marco, como na trilha.

        É a mesma tela da trilha, e de propósito: a linha à esquerda é o
        caminho, vermelha até o módulo da próxima lição, e cada módulo é um
        marco com o número no poste. A vereda não tem avaliação final, e a
        chegada é o que ela rende — a insígnia e o Token.Web() —, com o poste
        "Fim" no lugar da prova.
      */}
      <ol className="placas">
        {vereda.modulos.map((m, idx) => {
          const doModulo = m.licoes.filter(l => licaoVencida(l, feito)).length;
          const percentualDoModulo = m.licoes.length ? Math.round((doModulo / m.licoes.length) * 100) : 0;
          const estado = idx === atual ? 'atual' : doModulo === m.licoes.length ? 'feito' : 'futuro';
          const andado = tudoVencido || idx < atual;
          return (
            <li key={m.id} className={`placa ${estado}${andado ? ' andado' : ''}`}>
              <span className="placa-no" aria-hidden="true" />
              <span className="placa-braco" aria-hidden="true" />
              <section className="card placa-card">
                <div className="placa-poste">
                  <span className="placa-poste-rot">Marco</span>
                  <span className="placa-poste-num">{idx + 1}</span>
                </div>
                <div className="placa-miolo">
                  <div className="placa-cab">
                    <h2>{m.titulo}</h2>
                    <span className="placa-pct"
                      style={{ color: percentualDoModulo === 100 ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                      {percentualDoModulo}%
                    </span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>{m.resumo}</p>
                  <div className="placa-barra">
                    <div className="flex-1"><ProgressBar percent={percentualDoModulo} height="sm" /></div>
                    <span className="text-xs whitespace-nowrap" style={{ color: 'var(--color-text-dim)' }}>
                      {doModulo} de {m.licoes.length} {m.licoes.length === 1 ? 'lição' : 'lições'}
                    </span>
                  </div>
                  <div className="placa-licoes">
                    {m.licoes.map(l => <Licao key={l.id} licao={l} />)}
                  </div>
                </div>
              </section>
            </li>
          );
        })}
        <li className={`placa ${tudoVencido ? 'feito' : 'futuro'}`}>
          <span className="placa-no" aria-hidden="true" />
          <span className="placa-braco" aria-hidden="true" />
          <section className="card placa-card">
            <div className="placa-poste">
              <span className="placa-poste-rot">Fim</span>
              <span className="placa-poste-num"><Flag aria-hidden="true" /></span>
            </div>
            <div className="placa-miolo">
              <div className="placa-cab"><h2>A chegada</h2></div>
              <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>
                {tudoVencido
                  ? <>Vereda concluída: a insígnia e o <MarcaEmTexto marca="token" /> são seus.</>
                  : <>Vencidas as {licoes.length} lições, a vereda rende a insígnia dela e o <MarcaEmTexto marca="token" />.</>}
              </p>
            </div>
          </section>
        </li>
      </ol>
    </div>
  );
}

export default function VeredaPage() {
  return (
    <Suspense fallback={<EsqueletoDePagina rotulo="Abrindo o laboratório..." />}>
      <Conteudo />
    </Suspense>
  );
}
