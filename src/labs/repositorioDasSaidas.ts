/**
 * O computador do módulo 9 da CC-MB005: o repositório das Saídas do clube.
 *
 * ── É o aplicativo que a pessoa acabou de escrever ───────────────────────
 * Cada commit da história é uma etapa das lições de aplicativo — as quatro
 * telas, a memória, o disco, a BrasilAPI, o comportamento sem rede, o aviso e
 * o tablet —, com o texto daquela etapa. Um projeto à parte para o terminal
 * ensinaria que versionar acontece num programa de mentira; é a decisão do
 * almoxarifado da CC006 e da agenda da CC-FE007, pelo motivo escrito lá.
 *
 * ── Um repositório por plataforma ────────────────────────────────────────
 * O código de Flutter não é o de Android, e a pessoa versiona o que escolheu.
 * As três histórias têm o mesmo tamanho e os mesmos dias, para a lição medir
 * a mesma coisa nas três: quinze commits em quatro dias, e cinco mudanças
 * feitas e não guardadas no quinto. Um commit por mudança chega aos vinte e
 * aos cinco dias ao mesmo tempo; o `git add .` chega aos cinco dias com
 * dezesseis — é a conta que separa um caminho do outro, sem a trava precisar
 * adivinhar intenção.
 *
 * O README chega só com o título. Escrevê-lo é a outra metade da lição, e um
 * README que já viesse com a instalação abriria a tarefa verde.
 */

import { arquivo, pasta, type Commit, type Maquina, type No } from './terminal';
import { DADOS_FLUTTER, MAIN_FLUTTER, MANIFESTO_FLUTTER, projetoFlutterDaEtapa, type EtapaDoApp } from './saidasDoClubeFlutter';
import { ATIVIDADE_ANDROID, DADOS_ANDROID, projetoAndroidDaEtapa } from './saidasDoClubeAndroid';
import { APP_IOS, DADOS_IOS, TELA_IOS, projetoIosDaEtapa } from './saidasDoClubeIos';
import type { PlataformaMobile } from './appDoProjeto';

export const RAIZ_DAS_SAIDAS = '/home/desbravador/saidas';

/** O dia da lição de versionar: o quinto, depois dos quatro da história. */
export const HOJE_DAS_SAIDAS = '2026-11-15';
const DIAS = ['2026-11-09', '2026-11-10', '2026-11-12', '2026-11-13'] as const;

const MANIFESTO_ANDROID = 'app/src/main/AndroidManifest.xml';
const GRADLE_ANDROID = 'app/build.gradle.kts';
const COR_IOS = 'Clube/Assets.xcassets/AccentColor.colorset/Contents.json';

const README_DE_PARTIDA = '# Saídas do clube\n';

/* O que o `flutter create`, o Android Studio e o Xcode deixam na pasta e que
   o app em si não lê. Eles existem porque é o que a pasta de verdade tem, e
   porque cada um é um assunto que se commita sozinho. */
const GITIGNORE_FLUTTER = '.dart_tool/\nbuild/\n.flutter-plugins\n.flutter-plugins-dependencies\n';
const GITIGNORE_ANDROID = '.gradle/\nbuild/\nlocal.properties\n.idea/\n';
const GITIGNORE_IOS = 'DerivedData/\nxcuserdata/\n*.xcuserstate\n';
const ANALISE_FLUTTER = 'include: package:flutter_lints/flutter.yaml\n';
const SETTINGS_ANDROID = 'rootProject.name = "Saidas"\ninclude(":app")\n';
const corDeDestaque = (verde: string) => `{
  "colors" : [
    {
      "color" : {
        "color-space" : "srgb",
        "components" : { "red" : "0.106", "green" : "${verde}", "blue" : "0.243", "alpha" : "1.000" }
      },
      "idiom" : "universal"
    }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
`;
const PASTA_DE_RECURSOS = '{\n  "info" : { "author" : "xcode", "version" : 1 }\n}\n';
const ICONE_DO_APP = `{
  "images" : [
    { "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
`;

type Mudancas = Record<string, string | null>;
type Passo = [dia: 0 | 1 | 2 | 3, mensagem: string, mudou: Mudancas];

/** O arquivo de uma etapa, pelo nome: a história lê o texto que as lições mostraram. */
const DO: Record<PlataformaMobile, (e: EtapaDoApp, nome: string) => string> = {
  flutter: (e, nome) => projetoFlutterDaEtapa(e)[nome],
  android: (e, nome) => projetoAndroidDaEtapa(e)[nome],
  ios: (e, nome) => projetoIosDaEtapa(e)[nome],
};

const TELAS = 'Monta as quatro telas e leva o feriado tocado';
const MEMORIA = 'Guarda as anotações enquanto o app está aberto';
const DISCO = 'Grava as anotações no aparelho';
const API = 'Busca os feriados na BrasilAPI';
const OFFLINE = 'Avisa sem rede e mostra a última lista salva';
const AVISO = 'Avisa o feriado com uma notificação';
const TABLET = 'Mostra a lista e o feriado lado a lado no tablet';
const README = 'Começa o README com o nome do app';

function passos(p: PlataformaMobile): Passo[] {
  const de = DO[p];
  switch (p) {
    case 'flutter': return [
      [0, 'Cria o projeto Flutter das Saídas', {
        [MAIN_FLUTTER]: de('comeco', MAIN_FLUTTER), [DADOS_FLUTTER]: de('comeco', DADOS_FLUTTER),
        'pubspec.yaml': de('comeco', 'pubspec.yaml'), '.gitignore': GITIGNORE_FLUTTER, 'analysis_options.yaml': ANALISE_FLUTTER,
      }],
      [0, README, { 'README.md': README_DE_PARTIDA }],
      [0, TELAS, { [MAIN_FLUTTER]: de('telas', MAIN_FLUTTER) }],
      [0, MEMORIA, { [MAIN_FLUTTER]: de('memoria', MAIN_FLUTTER) }],
      [1, 'Acrescenta o pacote shared_preferences', { 'pubspec.yaml': de('disco', 'pubspec.yaml') }],
      [1, DISCO, { [MAIN_FLUTTER]: de('disco', MAIN_FLUTTER) }],
      [1, 'Acrescenta o pacote http', { 'pubspec.yaml': de('api', 'pubspec.yaml') }],
      [1, 'Pede a licença de internet no manifesto', { [MANIFESTO_FLUTTER]: de('api', MANIFESTO_FLUTTER) }],
      [1, API, { [MAIN_FLUTTER]: de('api', MAIN_FLUTTER) }],
      [1, 'Apaga a lista de feriados escrita à mão', { [DADOS_FLUTTER]: null }],
      [2, OFFLINE, { [MAIN_FLUTTER]: de('offline', MAIN_FLUTTER) }],
      [2, 'Acrescenta os pacotes de licença e de notificação', { 'pubspec.yaml': de('aviso', 'pubspec.yaml') }],
      [2, 'Pede a licença de notificar no manifesto', { [MANIFESTO_FLUTTER]: de('aviso', MANIFESTO_FLUTTER) }],
      [2, AVISO, { [MAIN_FLUTTER]: de('aviso', MAIN_FLUTTER) }],
      [3, TABLET, { [MAIN_FLUTTER]: de('adaptar', MAIN_FLUTTER) }],
    ];
    case 'android': return [
      [0, 'Cria o projeto Android das Saídas', {
        [MANIFESTO_ANDROID]: de('comeco', MANIFESTO_ANDROID), [GRADLE_ANDROID]: de('comeco', GRADLE_ANDROID),
        [ATIVIDADE_ANDROID]: de('comeco', ATIVIDADE_ANDROID),
      }],
      [0, 'Acrescenta os feriados de 2026', { [DADOS_ANDROID]: de('comeco', DADOS_ANDROID) }],
      [0, 'Ignora a pasta build e o local.properties', { '.gitignore': GITIGNORE_ANDROID }],
      [0, 'Dá ao projeto o nome Saidas no Gradle', { 'settings.gradle.kts': SETTINGS_ANDROID }],
      [0, README, { 'README.md': README_DE_PARTIDA }],
      [1, TELAS, { [ATIVIDADE_ANDROID]: de('telas', ATIVIDADE_ANDROID) }],
      [1, MEMORIA, { [ATIVIDADE_ANDROID]: de('memoria', ATIVIDADE_ANDROID) }],
      [1, DISCO, { [ATIVIDADE_ANDROID]: de('disco', ATIVIDADE_ANDROID) }],
      [2, 'Pede a licença de internet no manifesto', { [MANIFESTO_ANDROID]: de('api', MANIFESTO_ANDROID) }],
      [2, 'Lê os feriados do JSON da BrasilAPI', { [DADOS_ANDROID]: de('api', DADOS_ANDROID) }],
      [2, API, { [ATIVIDADE_ANDROID]: de('api', ATIVIDADE_ANDROID) }],
      [2, OFFLINE, { [ATIVIDADE_ANDROID]: de('offline', ATIVIDADE_ANDROID) }],
      [3, 'Pede a licença de notificar no manifesto', { [MANIFESTO_ANDROID]: de('aviso', MANIFESTO_ANDROID) }],
      [3, AVISO, { [ATIVIDADE_ANDROID]: de('aviso', ATIVIDADE_ANDROID) }],
      [3, TABLET, { [ATIVIDADE_ANDROID]: de('adaptar', ATIVIDADE_ANDROID) }],
    ];
    case 'ios': return [
      [0, 'Cria o projeto do Xcode das Saídas', { [APP_IOS]: de('comeco', APP_IOS), [TELA_IOS]: de('comeco', TELA_IOS) }],
      [0, 'Acrescenta os feriados de 2026', { [DADOS_IOS]: de('comeco', DADOS_IOS) }],
      [0, 'Ignora a pasta DerivedData e as preferências de cada um', { '.gitignore': GITIGNORE_IOS }],
      [0, 'Cria a pasta de recursos do app', { 'Clube/Assets.xcassets/Contents.json': PASTA_DE_RECURSOS }],
      [0, 'Reserva o lugar do ícone do app', { 'Clube/Assets.xcassets/AppIcon.appiconset/Contents.json': ICONE_DO_APP }],
      [0, 'Escolhe o verde do clube como cor de destaque', { [COR_IOS]: corDeDestaque('0.600') }],
      [0, README, { 'README.md': README_DE_PARTIDA }],
      [1, TELAS, { [TELA_IOS]: de('telas', TELA_IOS) }],
      [1, MEMORIA, { [TELA_IOS]: de('memoria', TELA_IOS) }],
      [1, DISCO, { [TELA_IOS]: de('disco', TELA_IOS) }],
      [2, 'Lê os feriados do JSON da BrasilAPI', { [DADOS_IOS]: de('api', DADOS_IOS) }],
      [2, API, { [TELA_IOS]: de('api', TELA_IOS) }],
      [2, OFFLINE, { [TELA_IOS]: de('offline', TELA_IOS) }],
      [3, AVISO, { [TELA_IOS]: de('aviso', TELA_IOS) }],
      [3, TABLET, { [TELA_IOS]: de('adaptar', TELA_IOS) }],
    ];
    default: {
      const nada: never = p;
      return nada;
    }
  }
}

type Arquivos = Record<string, string>;

const aplicar = (arvore: Arquivos, mudou: Mudancas): Arquivos => {
  const nova = { ...arvore };
  for (const [nome, texto] of Object.entries(mudou)) {
    if (texto === null) delete nova[`${RAIZ_DAS_SAIDAS}/${nome}`];
    else nova[`${RAIZ_DAS_SAIDAS}/${nome}`] = texto;
  }
  return nova;
};

/** Os quinze commits dos quatro dias de trabalho, do mais velho ao mais novo. */
export function commitsDasSaidas(p: PlataformaMobile): Commit[] {
  const commits: Commit[] = [];
  let arvore: Arquivos = {};
  passos(p).forEach(([dia, mensagem, mudou], i) => {
    arvore = aplicar(arvore, mudou);
    commits.push({ id: `s${i + 1}`, mensagem, arvore, pai: i === 0 ? null : `s${i}`, ramo: 'main', data: DIAS[dia] });
  });
  return commits;
}

/* ── As cinco mudanças da noite em que ninguém commitou ────────────────────── */

const SEM_REDE = 'Sem conexão. Ligue a internet e tente de novo.';
const SEM_REDE_NOVO = 'Sem conexão. Ligue a internet ou o Wi-Fi e toque em Tentar de novo.';

/** Troca um trecho que tem de existir: se o texto da etapa mudar, a mudança some calada. */
function trocar(texto: string, de: string, para: string): string {
  if (!texto.includes(de)) throw new Error(`O trecho "${de}" não está mais no arquivo.`);
  return texto.replace(de, para);
}

export interface MudancaPendente {
  arquivo: string;
  /** A mensagem que a solução de referência usa. */
  mensagem: string;
}

/**
 * Cinco, em cinco arquivos, e cada uma é um assunto só. É por isso que cada
 * uma pede o seu commit.
 */
export function mudancasPendentesDasSaidas(p: PlataformaMobile): (MudancaPendente & { texto: string })[] {
  const commits = commitsDasSaidas(p);
  const ultimo = relativos(commits[commits.length - 1].arvore);
  const tela: Record<PlataformaMobile, string> = { flutter: MAIN_FLUTTER, android: ATIVIDADE_ANDROID, ios: TELA_IOS };
  const texto = { arquivo: tela[p], mensagem: 'Diz na tela sem rede qual botão tocar', texto: trocar(ultimo[tela[p]], SEM_REDE, SEM_REDE_NOVO) };
  switch (p) {
    case 'flutter': return [
      texto,
      { arquivo: 'pubspec.yaml', mensagem: 'Sobe a versão para 1.0.1', texto: trocar(ultimo['pubspec.yaml'], 'version: 1.0.0+1', 'version: 1.0.1+2') },
      { arquivo: MANIFESTO_FLUTTER, mensagem: 'Põe o nome inteiro do app embaixo do ícone', texto: trocar(ultimo[MANIFESTO_FLUTTER], 'android:label="Saídas"', 'android:label="Saídas do Clube"') },
      { arquivo: '.gitignore', mensagem: 'Tira os APKs gerados do controle de versão', texto: `${ultimo['.gitignore']}*.apk\n` },
      { arquivo: 'analysis_options.yaml', mensagem: 'Liga o aviso de print esquecido no código', texto: `${ultimo['analysis_options.yaml']}\nlinter:\n  rules:\n    - avoid_print\n` },
    ];
    case 'android': return [
      texto,
      { arquivo: DADOS_ANDROID, mensagem: 'Explica o que lerFeriados recebe', texto: trocar(ultimo[DADOS_ANDROID], 'fun lerFeriados', '/** Lê a resposta da BrasilAPI: uma lista de feriados em JSON. */\nfun lerFeriados') },
      { arquivo: GRADLE_ANDROID, mensagem: 'Sobe a versão para 1.0.1', texto: trocar(trocar(ultimo[GRADLE_ANDROID], 'versionCode = 1', 'versionCode = 2'), 'versionName = "1.0"', 'versionName = "1.0.1"') },
      { arquivo: MANIFESTO_ANDROID, mensagem: 'Põe o nome inteiro do app embaixo do ícone', texto: trocar(ultimo[MANIFESTO_ANDROID], 'android:label="Saídas"', 'android:label="Saídas do Clube"') },
      { arquivo: '.gitignore', mensagem: 'Tira os APKs gerados do controle de versão', texto: `${ultimo['.gitignore']}*.apk\n` },
    ];
    case 'ios': return [
      texto,
      { arquivo: DADOS_IOS, mensagem: 'Explica o que lerFeriados recebe', texto: trocar(ultimo[DADOS_IOS], 'func lerFeriados', '/// Lê a resposta da BrasilAPI: uma lista de feriados em JSON.\nfunc lerFeriados') },
      { arquivo: APP_IOS, mensagem: 'Diz no ClubeApp qual é a primeira tela', texto: trocar(ultimo[APP_IOS], '@main', '/// O app começa pela lista dos feriados.\n@main') },
      { arquivo: COR_IOS, mensagem: 'Escurece o verde de destaque para ler no sol', texto: corDeDestaque('0.400') },
      { arquivo: '.gitignore', mensagem: 'Tira os arquivos .ipa gerados do controle de versão', texto: `${ultimo['.gitignore']}*.ipa\n` },
    ];
    default: {
      const nada: never = p;
      return nada;
    }
  }
}

/* ── O disco ───────────────────────────────────────────────────────────────── */

const relativos = (arvore: Arquivos): Arquivos =>
  Object.fromEntries(Object.entries(arvore).map(([c, t]) => [c.slice(RAIZ_DAS_SAIDAS.length + 1), t]));

/** A pasta, com as subpastas que os caminhos pedem. */
function discoCom(arquivos: Arquivos): No {
  const raiz: Record<string, unknown> = {};
  for (const [caminho, texto] of Object.entries(arquivos)) {
    const partes = caminho.split('/');
    let atual = raiz;
    partes.slice(0, -1).forEach(p => { atual = (atual[p] ??= {}) as Record<string, unknown>; });
    atual[partes[partes.length - 1]] = texto;
  }
  const montar = (o: Record<string, unknown>): No => pasta(Object.fromEntries(Object.entries(o)
    .map(([n, v]) => [n, typeof v === 'string' ? arquivo(v) : montar(v as Record<string, unknown>)])));
  return pasta({ home: pasta({ desbravador: pasta({ saidas: montar(raiz) }) }) });
}

/** O computador do módulo 9, na plataforma da pessoa: quinze commits em quatro dias, e cinco mudanças por guardar. */
export function computadorDasSaidas(p: PlataformaMobile): Maquina {
  const commits = commitsDasSaidas(p);
  const disco = {
    ...relativos(commits[commits.length - 1].arvore),
    ...Object.fromEntries(mudancasPendentesDasSaidas(p).map(m => [m.arquivo, m.texto])),
  };
  return {
    disco: discoCom(disco),
    cwd: RAIZ_DAS_SAIDAS,
    repo: {
      raiz: RAIZ_DAS_SAIDAS,
      commits,
      ramos: { main: commits[commits.length - 1].id },
      ramoAtual: 'main',
      preparados: [],
      remoto: null,
      publicado: {},
      aguardando: [],
    },
    historico: [],
    instalados: [],
    hoje: HOJE_DAS_SAIDAS,
  };
}

/* ── O README, que é o requisito 7 ─────────────────────────────────────────── */

/** O README como a solução de referência o escreve, em cada plataforma. */
export function readmeDasSaidas(p: PlataformaMobile): string {
  const descricao = `# Saídas do clube

## Descrição

As Saídas do clube mostram os feriados do ano, guardam no celular o que a unidade combinou para cada um e avisam no dia. Funciona sem internet com a última lista que baixou.
`;
  const instalacao = p === 'ios'
    ? `## Instalação

1. No iPhone, instale o app TestFlight pela App Store.
2. Abra o convite que chegou por e-mail e toque em Aceitar.
3. No TestFlight, toque em Instalar ao lado das Saídas.
4. Na primeira vez que abrir, responda se o app pode mandar notificações.
`
    : `## Instalação

1. Baixe o arquivo saidas.apk no celular Android.
2. Toque no arquivo e, quando o Android pedir, permita instalar apps desconhecidos pelo navegador ou pelo gerenciador de arquivos.
3. Toque em Instalar e depois em Abrir.
4. Na primeira vez que tocar em Avisar, responda se o app pode mandar notificações.
`;
  const internet = p === 'ios'
    ? ''
    : '- **Internet**: para buscar a lista de feriados na BrasilAPI. Sem ela, o app mostra a última lista salva.\n';
  const permissoes = `## Permissões

${internet}- **Notificações**: para avisar no dia do feriado o que a unidade combinou. O app só pede quando você toca em Avisar, e funciona igual se você negar.
`;
  return `${descricao}\n${instalacao}\n${permissoes}`;
}
