import type { EtapaDoApp } from './saidasDoClubeFlutter';
import type { PlataformaMobile } from './appDoProjeto';

/**
 * O módulo 8 da CC-MB005: o arquivo instalável, e o celular de outra pessoa.
 *
 * ── O requisito pede o aparelho de outra pessoa, sem a IDE ───────────────
 * Rodar no emulador e rodar no próprio celular pelo cabo são o Run da IDE: o
 * Android Studio, o Xcode ou o `flutter run` instalam por baixo dos panos, e
 * a pessoa nunca vê o arquivo. O requisito 5 pede o caminho de quem não tem
 * IDE nenhuma — a Ana, conselheira da unidade, com o celular dela. Por isso o
 * laboratório tem duas metades: o computador, onde se gera o arquivo, e o
 * celular da Ana, onde ele chega e se instala.
 *
 * ── Três armadilhas, e cada uma acontece de verdade ──────────────────────
 * A pasta de saída já tem um APK da semana passada, gerado quando o app só
 * tinha as quatro telas. Ele tem o nome certo e instala sem reclamar — e a
 * Ana recebe um aplicativo sem o aviso e sem a BrasilAPI. O arquivo guarda o
 * código de quando foi gerado, e o nome não diz de quando é.
 *
 * O Android Studio propõe o Android App Bundle primeiro, porque é o que a
 * Play Store pede. O .aab não se instala no celular: mandado à Ana, nenhum
 * aplicativo dela o abre.
 *
 * No iPhone, o TestFlight já tem o build 1, da mesma semana. Convidar a Ana
 * enquanto o build novo ainda está em processamento instala o que estiver
 * pronto — o build velho.
 *
 * ── O que se confere é o celular dela ────────────────────────────────────
 * As tarefas perguntam o que chegou à Ana e o que ela abriu, e não que botão
 * foi apertado: gerar o arquivo certo e mandar o velho deixa o celular dela
 * com o app velho, e a tarefa vermelha.
 */

/** O código de agora: o aplicativo que as lições deixaram pronto. */
export const ETAPA_DE_AGORA: EtapaDoApp = 'adaptar';
/** O que a pasta guarda da semana passada. */
export const ETAPA_DA_SEMANA_PASSADA: EtapaDoApp = 'telas';

export const HOJE_DO_INSTALAVEL = '2026-11-14';
const SEMANA_PASSADA = '2026-11-09';

export const EMAIL_DA_ANA = 'ana.ribeiro@clubepioneiros.org.br';

export interface ArquivoGerado {
  caminho: string;
  formato: 'apk' | 'aab' | 'ipa';
  /** De que etapa do código ele foi gerado: o arquivo congela o código daquela hora. */
  etapa: EtapaDoApp;
  data: string;
  /** Em megabytes, como o gerenciador de arquivos mostra. */
  tamanho: number;
}

export interface BuildDoTestFlight {
  numero: number;
  etapa: EtapaDoApp;
  /** O TestFlight leva alguns minutos para processar o build enviado; até lá, ninguém o instala. */
  processado: boolean;
}

/** As telas do celular da Ana. */
export type TelaDaAna =
  | 'inicio' | 'chat' | 'sem-app-para-abrir' | 'bloqueado' | 'configuracoes' | 'instalar'
  | 'instalado' | 'app' | 'app-store' | 'testflight' | 'email';

export interface CelularDaAna {
  tela: TelaDaAna;
  /** O arquivo que chegou pelo chat do clube. */
  recebido: ArquivoGerado | null;
  /** Ela permitiu ao chat instalar apps desconhecidos — no Android, a licença é por aplicativo de origem. */
  permiteDesconhecidos: boolean;
  /** A etapa do app que está instalado no celular dela. */
  instalado: EtapaDoApp | null;
  /** Ela abriu o app depois de instalá-lo. */
  abriu: boolean;
  /** iPhone: o app TestFlight, o convite aceito. */
  testflight: boolean;
  conviteAceito: boolean;
}

export interface ContextoDoInstalavel {
  plataforma: PlataformaMobile;
  /** Android e Flutter: os arquivos nas pastas de saída. */
  pasta: ArquivoGerado[];
  /** iPhone: o que foi arquivado no Organizer, e o que o TestFlight tem. */
  arquivados: EtapaDoApp[];
  testflight: BuildDoTestFlight[];
  convidados: string[];
  /** O que foi mandado à Ana pelo chat do clube. */
  enviado: ArquivoGerado | null;
  ana: CelularDaAna;
}

const CAMINHO_DO_APK: Record<'flutter' | 'android', string> = {
  flutter: 'build/app/outputs/flutter-apk/app-release.apk',
  android: 'app/release/app-release.apk',
};
const CAMINHO_DO_AAB: Record<'flutter' | 'android', string> = {
  flutter: 'build/app/outputs/bundle/release/app-release.aab',
  android: 'app/release/app-release.aab',
};

const ANA_DE_PARTIDA: CelularDaAna = {
  tela: 'inicio', recebido: null, permiteDesconhecidos: false, instalado: null, abriu: false, testflight: false, conviteAceito: false,
};

export function contextoDoInstalavel(plataforma: PlataformaMobile): ContextoDoInstalavel {
  const pasta: ArquivoGerado[] = plataforma === 'ios' ? [] : [{
    caminho: CAMINHO_DO_APK[plataforma], formato: 'apk', etapa: ETAPA_DA_SEMANA_PASSADA, data: SEMANA_PASSADA, tamanho: 17.2,
  }];
  return {
    plataforma,
    pasta,
    arquivados: [],
    testflight: plataforma === 'ios' ? [{ numero: 1, etapa: ETAPA_DA_SEMANA_PASSADA, processado: true }] : [],
    convidados: [],
    enviado: null,
    ana: ANA_DE_PARTIDA,
  };
}

/** Grava o arquivo na pasta, por cima do que tiver o mesmo caminho — como o build faz. */
function gravar(ctx: ContextoDoInstalavel, a: ArquivoGerado): ContextoDoInstalavel {
  return { ...ctx, pasta: [...ctx.pasta.filter(x => x.caminho !== a.caminho), a] };
}

/* ── Flutter: o terminal ─────────────────────────────────────────────────── */

/**
 * O que o `flutter` responde na pasta do projeto. Só os comandos do caminho:
 * gerar o APK, gerar o pacote da loja, listar, e o `flutter install`, que pede
 * um aparelho ligado no cabo — é o caminho da IDE, e o celular da Ana não
 * está ali.
 */
export function comandoDoFlutter(ctx: ContextoDoInstalavel, linha: string): { ctx: ContextoDoInstalavel; saida: string[] } {
  const c = linha.trim().replace(/\s+/g, ' ');
  if (c === 'flutter build apk' || c === 'flutter build apk --release') {
    const a: ArquivoGerado = { caminho: CAMINHO_DO_APK.flutter, formato: 'apk', etapa: ETAPA_DE_AGORA, data: HOJE_DO_INSTALAVEL, tamanho: 19.4 };
    return { ctx: gravar(ctx, a), saida: ['Running Gradle task \'assembleRelease\'...', `✓ Built ${a.caminho} (${a.tamanho}MB)`] };
  }
  if (c === 'flutter build appbundle') {
    const a: ArquivoGerado = { caminho: CAMINHO_DO_AAB.flutter, formato: 'aab', etapa: ETAPA_DE_AGORA, data: HOJE_DO_INSTALAVEL, tamanho: 21.8 };
    return { ctx: gravar(ctx, a), saida: ['Running Gradle task \'bundleRelease\'...', `✓ Built ${a.caminho} (${a.tamanho}MB)`] };
  }
  if (c === 'flutter install' || c === 'flutter run') {
    return { ctx, saida: ['No supported devices connected.', '', '[simulador] O celular da Ana não está ligado neste computador: ele recebe o arquivo pelo chat.'] };
  }
  if (c.startsWith('ls')) {
    const pasta = c.slice(2).trim().replace(/\/$/, '');
    const nomes = ctx.pasta.filter(a => !pasta || a.caminho.startsWith(`${pasta}/`)).map(a => (pasta ? a.caminho.slice(pasta.length + 1) : a.caminho));
    return { ctx, saida: nomes.length ? nomes : [pasta ? `ls: ${pasta}: não existe` : 'lib  pubspec.yaml'] };
  }
  if (c === '') return { ctx, saida: [] };
  return { ctx, saida: [`[simulador] Este terminal responde a flutter build apk, flutter build appbundle, flutter install e ls.`] };
}

/* ── Android: Build › Generate Signed App Bundle or APK ─────────────────── */

export interface EscolhaDoAssistente {
  formato: 'apk' | 'aab';
  /** A chave que assina: o caminho e a senha, que precisam ter pelo menos seis caracteres. */
  chave: { caminho: string; senha: string; apelido: string };
  variante: 'release' | 'debug';
}

/** Por que o assistente não segue, ou `null`. */
export function problemaDaChave(e: EscolhaDoAssistente): string | null {
  if (!e.chave.caminho.trim()) return 'Escolha onde guardar o arquivo da chave.';
  if (e.chave.senha.length < 6) return 'A senha da chave precisa ter pelo menos 6 caracteres.';
  if (!e.chave.apelido.trim()) return 'Dê um apelido à chave.';
  return null;
}

export function gerarAssinado(ctx: ContextoDoInstalavel, e: EscolhaDoAssistente): ContextoDoInstalavel {
  if (problemaDaChave(e)) return ctx;
  const caminho = e.formato === 'apk' ? CAMINHO_DO_APK.android : CAMINHO_DO_AAB.android;
  const final = e.variante === 'debug' ? caminho.replace('release', 'debug').replace('app-release', 'app-debug') : caminho;
  return gravar(ctx, { caminho: final, formato: e.formato, etapa: ETAPA_DE_AGORA, data: HOJE_DO_INSTALAVEL, tamanho: e.formato === 'apk' ? 9.6 : 8.9 });
}

/* ── iPhone: Archive, Distribute e TestFlight ──────────────────────────── */

export function arquivar(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  return { ...ctx, arquivados: [...ctx.arquivados, ETAPA_DE_AGORA] };
}

/**
 * Distribui o último arquivado. Pelo TestFlight o build sobe e fica em
 * processamento; pela depuração sai um .ipa que só instala nos aparelhos
 * registrados na conta — e o da Ana não está.
 */
export function distribuir(ctx: ContextoDoInstalavel, metodo: 'testflight' | 'depuracao'): ContextoDoInstalavel {
  const etapa = ctx.arquivados[ctx.arquivados.length - 1];
  if (!etapa) return ctx;
  if (metodo === 'depuracao') {
    return gravar(ctx, { caminho: 'Saidas/Saidas.ipa', formato: 'ipa', etapa, data: HOJE_DO_INSTALAVEL, tamanho: 12.1 });
  }
  const numero = Math.max(0, ...ctx.testflight.map(b => b.numero)) + 1;
  return { ...ctx, testflight: [...ctx.testflight, { numero, etapa, processado: false }] };
}

/** O App Store Connect, depois de alguns minutos: o que estava em processamento fica pronto. */
export function terminarProcessamento(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  return { ...ctx, testflight: ctx.testflight.map(b => ({ ...b, processado: true })) };
}

export function convidar(ctx: ContextoDoInstalavel, email: string): ContextoDoInstalavel {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || ctx.convidados.includes(e)) return ctx;
  return { ...ctx, convidados: [...ctx.convidados, e] };
}

/** O build que o TestFlight instala: o maior número já processado. */
export function buildDisponivel(ctx: ContextoDoInstalavel): BuildDoTestFlight | null {
  const prontos = ctx.testflight.filter(b => b.processado);
  return prontos.length ? prontos.reduce((a, b) => (b.numero > a.numero ? b : a)) : null;
}

/* ── O chat do clube ───────────────────────────────────────────────────── */

export function enviar(ctx: ContextoDoInstalavel, caminho: string): ContextoDoInstalavel {
  const a = ctx.pasta.find(x => x.caminho === caminho);
  if (!a) return ctx;
  return { ...ctx, enviado: a, ana: { ...ctx.ana, recebido: a } };
}

/* ── O celular da Ana ──────────────────────────────────────────────────── */

const naAna = (ctx: ContextoDoInstalavel, ana: Partial<CelularDaAna>): ContextoDoInstalavel => ({ ...ctx, ana: { ...ctx.ana, ...ana } });

export function irPara(ctx: ContextoDoInstalavel, tela: TelaDaAna): ContextoDoInstalavel {
  return naAna(ctx, { tela });
}

/**
 * A Ana toca no arquivo que chegou. O que acontece depende do arquivo, e não
 * de quem mandou: o .aab e o .ipa não têm quem os abra; o .apk esbarra na
 * licença de instalar apps desconhecidos, até ela permitir.
 */
export function tocarNoArquivo(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  const r = ctx.ana.recebido;
  if (!r) return ctx;
  if (r.formato !== 'apk' || ctx.plataforma === 'ios') return naAna(ctx, { tela: 'sem-app-para-abrir' });
  return naAna(ctx, { tela: ctx.ana.permiteDesconhecidos ? 'instalar' : 'bloqueado' });
}

export function permitirDesconhecidos(ctx: ContextoDoInstalavel, permitir: boolean): ContextoDoInstalavel {
  return naAna(ctx, { permiteDesconhecidos: permitir });
}

export function instalar(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  if (ctx.plataforma === 'ios') {
    const b = buildDisponivel(ctx);
    if (!ctx.ana.conviteAceito || !b) return ctx;
    return naAna(ctx, { instalado: b.etapa, abriu: false, tela: 'testflight' });
  }
  const r = ctx.ana.recebido;
  if (!r || r.formato !== 'apk' || !ctx.ana.permiteDesconhecidos) return ctx;
  return naAna(ctx, { instalado: r.etapa, abriu: false, tela: 'instalado' });
}

export function abrirApp(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  if (!ctx.ana.instalado) return ctx;
  return naAna(ctx, { abriu: true, tela: 'app' });
}

export function instalarTestFlight(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  return naAna(ctx, { testflight: true, tela: 'inicio' });
}

/** O convite chega ao e-mail dela; aceitá-lo pede o TestFlight instalado. */
export function aceitarConvite(ctx: ContextoDoInstalavel): ContextoDoInstalavel {
  if (!ctx.convidados.includes(EMAIL_DA_ANA) || !ctx.ana.testflight) return ctx;
  return naAna(ctx, { conviteAceito: true, tela: 'testflight' });
}

/* ── As tarefas ────────────────────────────────────────────────────────── */

export interface MetaDoInstalavel {
  id: string;
  titulo: string;
  passos: Record<PlataformaMobile, string[]>;
  feita: (ctx: ContextoDoInstalavel) => boolean;
  /** Quando não está feita, o que se lê sobre por quê — só o que a tela da pessoa já mostraria. */
  detalhe?: (ctx: ContextoDoInstalavel) => string | undefined;
}

const geradoAgora = (ctx: ContextoDoInstalavel) => ctx.plataforma === 'ios'
  ? ctx.testflight.some(b => b.etapa === ETAPA_DE_AGORA && b.processado)
  : ctx.pasta.some(a => a.formato === 'apk' && a.etapa === ETAPA_DE_AGORA);

export const METAS_DO_INSTALAVEL: MetaDoInstalavel[] = [
  {
    id: 'gerou-o-instalavel',
    titulo: 'Gerar o instalável do código de agora',
    passos: {
      flutter: ['No terminal do computador, digite: flutter build apk', 'Ele grava o app-release.apk por cima do da semana passada.'],
      android: [
        'No menu Build, escolha Generate Signed App Bundle or APK.',
        'Escolha APK, e não Android App Bundle: o .aab é para a loja, e o celular não o instala.',
        'Crie uma chave nova, com senha de pelo menos 6 caracteres, e escolha a variante release.',
      ],
      ios: [
        'No menu Product, escolha Archive.',
        'No Organizer, toque em Distribute App e escolha TestFlight & App Store.',
        'No App Store Connect, toque em Atualizar até o build sair de Processando.',
      ],
    },
    feita: geradoAgora,
  },
  {
    id: 'mandou-o-que-abre',
    titulo: 'Mandar à Ana o arquivo que o celular dela abre',
    passos: {
      flutter: ['No painel Mandar à Ana, escolha o app-release.apk de hoje — confira a data.', 'O .aab e o APK da semana passada também estão na pasta; nenhum dos dois serve.'],
      android: ['No painel Mandar à Ana, escolha o app-release.apk de hoje — confira a data.', 'O .aab não abre no celular, e o APK da semana passada tem o app velho.'],
      ios: ['No App Store Connect, em Testadores, convide a Ana pelo e-mail dela.', `O e-mail está no cartão da Ana: ${EMAIL_DA_ANA}`],
    },
    feita: ctx => ctx.plataforma === 'ios'
      ? ctx.convidados.includes(EMAIL_DA_ANA)
      : ctx.enviado?.formato === 'apk' && ctx.enviado.etapa === ETAPA_DE_AGORA,
    detalhe: ctx => (ctx.plataforma !== 'ios' && ctx.enviado && ctx.enviado.formato === 'apk' && ctx.enviado.etapa !== ETAPA_DE_AGORA
      ? `O arquivo mandado é de ${ctx.enviado.data.split('-').reverse().slice(0, 2).join('/')}.` : undefined),
  },
  {
    id: 'instalou-sem-ide',
    titulo: 'A Ana instalou no celular dela, sem a IDE',
    passos: {
      flutter: ['No celular da Ana, abra o chat e toque no arquivo.', 'Ela precisa permitir instalar apps desconhecidos: toque em Configurações, ligue a opção e volte.', 'Toque em Instalar.'],
      android: ['No celular da Ana, abra o chat e toque no arquivo.', 'Ela precisa permitir instalar apps desconhecidos: toque em Configurações, ligue a opção e volte.', 'Toque em Instalar.'],
      ios: ['No celular da Ana, abra a App Store e instale o TestFlight.', 'Abra o e-mail e toque em Ver no TestFlight para aceitar o convite.', 'No TestFlight, toque em Instalar.'],
    },
    feita: ctx => ctx.ana.instalado !== null,
  },
  {
    id: 'abre-a-versao-de-agora',
    titulo: 'O app que abre no celular dela é o de agora',
    passos: {
      flutter: ['Toque em Abrir, ou no ícone das Saídas na tela inicial dela.', 'Toque num feriado. Se não aparecer o botão Avisar, ela instalou o arquivo da semana passada: gere de novo e mande o de hoje.'],
      android: ['Toque em Abrir, ou no ícone das Saídas na tela inicial dela.', 'Toque num feriado. Se não aparecer o botão Avisar, ela instalou o arquivo da semana passada: gere de novo e mande o de hoje.'],
      ios: ['No TestFlight, toque em Abrir.', 'Toque num feriado. Se não aparecer o botão Avisar, ela instalou o build 1: espere o novo sair de Processando e toque em Atualizar no TestFlight dela.'],
    },
    feita: ctx => ctx.ana.abriu && ctx.ana.instalado === ETAPA_DE_AGORA,
    detalhe: ctx => (ctx.ana.abriu && ctx.ana.instalado && ctx.ana.instalado !== ETAPA_DE_AGORA
      ? 'O app no celular da Ana não tem o aviso nem a BrasilAPI.' : undefined),
  },
];
