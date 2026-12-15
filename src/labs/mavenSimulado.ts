import { compilarJava, rodarCompilado, acharPrincipal, classeNaoEncontrada, type Classpath, type Compilacao, type ProcessoJava } from './javaSimulado';
import { rodarTestesJUnit } from './junitSimulado';
import { VERSAO_DO_JAVALIN, VERSAO_DO_JACKSON, VERSAO_DO_SLF4J, VERSAO_DO_JUNIT } from './bibliotecasJavalin';
import { linhaEColuna } from './javaLexico';
import { comNomesQualificados } from './javaTipos';
import type { MotorSqlJs } from './sqliteNoNode';
import type { Executor } from './javaExecucao';
import type { Obj } from './javaValores';

/**
 * O Maven 3.9.11 da CC-BE003, com o compilador e o `java` do simulador por
 * baixo.
 *
 * ── O que se confere é a saída inteira ───────────────────────────────────
 * O requisito 5 pede demonstrar um gerenciador de dependências e uma
 * ferramenta de build, e o que se demonstra é o que o terminal mostra: o
 * cabeçalho do projeto, cada plugin que roda na ordem do ciclo de vida, o
 * `BUILD SUCCESS` e, quando falha, o bloco de `[ERROR]` com o `-> [Help 1]`.
 * `mavenSimulado.test.ts` roda os mesmos comandos no Maven de verdade e
 * compara linha por linha — tirando as de download, que dependem do que o
 * computador já baixou, e as de tempo.
 *
 * ── O computador já usou o Maven uma vez ─────────────────────────────────
 * Os plugins do Maven estão no repositório local, e o que se baixa na frente
 * de quem estuda é só a dependência do projeto: o sqlite-jdbc, na primeira
 * vez que o `pom.xml` o pede. Os dezenas de downloads de plugin de um
 * computador zerado ensinariam que o Maven é uma cachoeira de linhas, e não
 * que ele busca o que o projeto declara.
 *
 * ── O `target` guarda o que foi compilado, e não o que está escrito ──────
 * É a diferença que o terminal mostra: mudar o código e rodar `exec:java`
 * sem compilar roda a versão de antes. O estado do `target` é o retrato dos
 * fontes do último `compile` que deu certo, e é por ele que o plugin diz
 * "Nothing to compile" ou "Recompiling the module because of changed source
 * code" — as mesmas três frases do maven-compiler-plugin 3.13.0. Depois de
 * uma compilação que falha o `target/classes` fica vazio, como fica de
 * verdade, e o `exec:java` não acha a classe.
 *
 * ── O driver existe por causa do `pom.xml` ───────────────────────────────
 * Sem a dependência, `import org.sqlite...` é pacote que não existe e o
 * `DriverManager` não acha driver para `jdbc:sqlite:`. O mesmo programa
 * rodado com `java -cp target/classes` também não acha — e com o jar do
 * repositório local no `-cp`, acha. É a lição do gerenciador de dependências
 * inteira, e ela acontece de verdade aqui.
 */

export const RAIZ_DO_PROJETO_JAVA = '/home/desbravador/clube';
export const REPOSITORIO_LOCAL = '/home/desbravador/.m2/repository';
const CENTRAL = 'https://repo.maven.apache.org/maven2';
const LINHA = '------------------------------------------------------------------------';
const LINHA_CURTA = '-------------------------------------------------------------';

/** O que o sqlite-jdbc publicou na Central, para o erro da versão que não existe ser o de verdade. */
const VERSOES_DO_SQLITE_JDBC = '3.5.7 3.5.8 3.5.9 3.5.9-universal 3.6.0 3.6.2 3.6.3 3.6.4 3.6.6.2 3.6.6 3.6.7 3.6.10 3.6.11 3.6.13 3.6.14.1 3.6.14.2 3.6.15 3.6.16 3.6.17.1 3.6.17 3.6.20 3.7.2 3.7.15-M1 3.8.5-pre1 3.8.6 3.8.7 3.8.9.1 3.8.9 3.8.10.1 3.8.10.2 3.8.11.1 3.8.11.2 3.8.11 3.14.2.1 3.14.2 3.15.0 3.15.1 3.16.1 3.18.0 3.19.3 3.20.0 3.20.1 3.21.0.1 3.21.0 3.23.1 3.25.2 3.27.2.1 3.27.2 3.28.0 3.30.1 3.31.1 3.32.3.1 3.32.3.2 3.32.3.3 3.32.3 3.34.0 3.35.0.1 3.35.0 3.36.0.1 3.36.0.2 3.36.0.3 3.36.0 3.39.2.0 3.39.2.1 3.39.3.0 3.39.4.0 3.39.4.1 3.40.0.0 3.40.1.0 3.41.0.0 3.41.0.1 3.41.2.0 3.41.2.1 3.41.2.2 3.42.0.0 3.42.0.1 3.43.0.0 3.43.2.0 3.43.2.1 3.43.2.2 3.44.0.0 3.44.1.0 3.45.0.0 3.45.1.0 3.45.2.0 3.45.3.0 3.46.0.0 3.46.0.1 3.46.1.0 3.46.1.1 3.46.1.2 3.46.1.3 3.47.0.0 3.47.1.0 3.47.2.0 3.48.0.0 3.49.0.0 3.49.1.0 3.50.1.0 3.50.2.0 3.50.3.0 3.51.0.0 3.51.1.0 3.51.1.1 3.51.2.0 3.51.3.0 3.53.0.0 3.53.1.0 3.53.2.0 3.53.2.1 3.53.4.0 3.54.1.0 3.55.0.0'.split(' ');
export const VERSAO_DO_SQLITE_JDBC = '3.47.1.0';

/**
 * O que o repositório local deste computador tem, além dos plugins: as
 * dependências que as lições pedem, cada uma numa versão. A árvore é a que o
 * `dependency:tree` do Maven de verdade escreve para ela — cada nó é
 * `grupo:artefato:versão`, e o que já apareceu antes na árvore não se repete.
 */
interface Conhecida {
  grupo: string;
  artefato: string;
  versao: string;
  /** O que ela põe no caminho de classes do simulador. */
  chave: keyof Classpath;
  tamanho: string;
  arvore: No2[];
}
type No2 = [string, No2[]];

const JETTY = '11.0.25';
const KOTLIN = '1.9.25';
export const DEPENDENCIAS_CONHECIDAS: Conhecida[] = [
  { grupo: 'org.xerial', artefato: 'sqlite-jdbc', versao: VERSAO_DO_SQLITE_JDBC, chave: 'sqliteJdbc', tamanho: '14 MB', arvore: [] },
  {
    grupo: 'io.javalin', artefato: 'javalin', versao: VERSAO_DO_JAVALIN, chave: 'javalin', tamanho: '1.1 MB',
    arvore: [
      [`org.slf4j:slf4j-api:${VERSAO_DO_SLF4J}`, []],
      [`org.eclipse.jetty:jetty-server:${JETTY}`, [
        [`org.eclipse.jetty:jetty-http:${JETTY}`, [[`org.eclipse.jetty:jetty-util:${JETTY}`, []]]],
        [`org.eclipse.jetty:jetty-io:${JETTY}`, []],
        ['org.eclipse.jetty.toolchain:jetty-jakarta-servlet-api:5.0.2', []],
      ]],
      [`org.eclipse.jetty.websocket:websocket-jetty-server:${JETTY}`, [
        [`org.eclipse.jetty:jetty-servlet:${JETTY}`, [[`org.eclipse.jetty:jetty-security:${JETTY}`, []]]],
        [`org.eclipse.jetty:jetty-webapp:${JETTY}`, [[`org.eclipse.jetty:jetty-xml:${JETTY}`, []]]],
        [`org.eclipse.jetty.websocket:websocket-jetty-api:${JETTY}`, []],
        [`org.eclipse.jetty.websocket:websocket-jetty-common:${JETTY}`, [[`org.eclipse.jetty.websocket:websocket-core-common:${JETTY}`, []]]],
        [`org.eclipse.jetty.websocket:websocket-servlet:${JETTY}`, [[`org.eclipse.jetty.websocket:websocket-core-server:${JETTY}`, []]]],
      ]],
      [`org.jetbrains.kotlin:kotlin-stdlib-jdk8:${KOTLIN}`, [
        [`org.jetbrains.kotlin:kotlin-stdlib:${KOTLIN}`, [['org.jetbrains:annotations:13.0', []]]],
        [`org.jetbrains.kotlin:kotlin-stdlib-jdk7:${KOTLIN}`, []],
      ]],
    ],
  },
  { grupo: 'org.slf4j', artefato: 'slf4j-simple', versao: VERSAO_DO_SLF4J, chave: 'slf4j', tamanho: '16 kB', arvore: [[`org.slf4j:slf4j-api:${VERSAO_DO_SLF4J}`, []]] },
  {
    grupo: 'com.fasterxml.jackson.core', artefato: 'jackson-databind', versao: VERSAO_DO_JACKSON, chave: 'jackson', tamanho: '1.6 MB',
    arvore: [[`com.fasterxml.jackson.core:jackson-annotations:${VERSAO_DO_JACKSON}`, []], [`com.fasterxml.jackson.core:jackson-core:${VERSAO_DO_JACKSON}`, []]],
  },
  {
    grupo: 'org.junit.jupiter', artefato: 'junit-jupiter', versao: VERSAO_DO_JUNIT, chave: 'junit', tamanho: '6.4 kB',
    arvore: [
      [`org.junit.jupiter:junit-jupiter-api:${VERSAO_DO_JUNIT}`, [
        ['org.opentest4j:opentest4j:1.3.0', []],
        ['org.junit.platform:junit-platform-commons:1.12.2', []],
        ['org.apiguardian:apiguardian-api:1.1.2', []],
      ]],
      [`org.junit.jupiter:junit-jupiter-params:${VERSAO_DO_JUNIT}`, []],
      [`org.junit.jupiter:junit-jupiter-engine:${VERSAO_DO_JUNIT}`, [['org.junit.platform:junit-platform-engine:1.12.2', []]]],
    ],
  },
];

const conhecida = (d: { grupo: string | null; artefato: string | null }) => DEPENDENCIAS_CONHECIDAS.find(k => k.grupo === d.grupo && k.artefato === d.artefato);

/** O caminho de classes que as dependências dão, nos escopos que valem para a etapa. */
function classpathDe(deps: Dependencia[], escopos: string[]): Classpath {
  const cp: Classpath = {};
  for (const d of deps) {
    const k = conhecida(d);
    if (k && d.versao === k.versao && escopos.includes(d.escopo)) cp[k.chave] = true;
  }
  return cp;
}

/* Os plugins que o Maven 3.9.11 liga ao ciclo de vida de um jar, com as versões dele. */
const PLUGINS: Record<string, { grupo: string; artefato: string; versao: string }> = {
  clean: { grupo: 'org.apache.maven.plugins', artefato: 'maven-clean-plugin', versao: '3.2.0' },
  resources: { grupo: 'org.apache.maven.plugins', artefato: 'maven-resources-plugin', versao: '3.3.1' },
  compiler: { grupo: 'org.apache.maven.plugins', artefato: 'maven-compiler-plugin', versao: '3.13.0' },
  surefire: { grupo: 'org.apache.maven.plugins', artefato: 'maven-surefire-plugin', versao: '3.2.5' },
  jar: { grupo: 'org.apache.maven.plugins', artefato: 'maven-jar-plugin', versao: '3.4.1' },
  install: { grupo: 'org.apache.maven.plugins', artefato: 'maven-install-plugin', versao: '3.1.2' },
  dependency: { grupo: 'org.apache.maven.plugins', artefato: 'maven-dependency-plugin', versao: '3.7.0' },
  /* Sem versão no `pom.xml`, o prefixo leva à última publicada; as lições a fixam, e o teste também. */
  exec: { grupo: 'org.codehaus.mojo', artefato: 'exec-maven-plugin', versao: '3.8.0' },
};

const FASES_PADRAO = ['validate', 'initialize', 'generate-sources', 'process-sources', 'generate-resources', 'process-resources', 'compile', 'process-classes', 'generate-test-sources', 'process-test-sources', 'generate-test-resources', 'process-test-resources', 'test-compile', 'process-test-classes', 'test', 'prepare-package', 'package', 'pre-integration-test', 'integration-test', 'post-integration-test', 'verify', 'install', 'deploy'];
const FASES_LIMPEZA = ['pre-clean', 'clean', 'post-clean'];
const FASES_SITE = ['pre-site', 'site', 'post-site', 'site-deploy'];
const TODAS_AS_FASES = [...FASES_LIMPEZA, ...FASES_PADRAO, ...FASES_SITE];

type Execucao = { plugin: string; objetivo: string; id: string };
const LIGACOES: Record<string, Execucao> = {
  clean: { plugin: 'clean', objetivo: 'clean', id: 'default-clean' },
  'process-resources': { plugin: 'resources', objetivo: 'resources', id: 'default-resources' },
  compile: { plugin: 'compiler', objetivo: 'compile', id: 'default-compile' },
  'process-test-resources': { plugin: 'resources', objetivo: 'testResources', id: 'default-testResources' },
  'test-compile': { plugin: 'compiler', objetivo: 'testCompile', id: 'default-testCompile' },
  test: { plugin: 'surefire', objetivo: 'test', id: 'default-test' },
  package: { plugin: 'jar', objetivo: 'jar', id: 'default-jar' },
  install: { plugin: 'install', objetivo: 'install', id: 'default-install' },
};

/* ── O projeto ───────────────────────────────────────────────────────── */

export interface Alvo {
  /** Os fontes do último `compile` que deu certo, pelo caminho; nulo quando o `target/classes` está vazio. */
  classes: Record<string, string> | null;
  /** O classpath daquela compilação: o que o `exec:java` e o `java -cp` vão encontrar junto. */
  jar: { classes: Record<string, string>; principal: string | null } | null;
  /** Os fontes do último `testCompile` que deu certo: o `target/test-classes`. */
  testes?: Record<string, string> | null;
}

export interface ProjetoMaven {
  /** Os arquivos do projeto, pelo caminho a partir da raiz: `pom.xml`, `src/main/java/clube/App.java`. */
  arquivos: Record<string, string>;
  bancos: Record<string, Uint8Array>;
  alvo: Alvo | null;
  /** O que já está no repositório local, `grupo:artefato:versão`. */
  baixados: string[];
}

export function projetoNovo(arquivos: Record<string, string>): ProjetoMaven {
  return { arquivos, bancos: {}, alvo: null, baixados: [] };
}

export interface LinhaDoTerminal { k: 'out' | 'err'; t: string }

export interface ResultadoDoTerminal {
  terminal: LinhaDoTerminal[];
  codigo: number;
  projeto: ProjetoMaven;
  /** O comando pediu o que o simulador não faz: a frase, em português. */
  limite: string | null;
  /** O programa passou do limite de passos. */
  limiteDePassos?: boolean;
  /**
   * O programa deixou um servidor ouvindo: o comando não acabou, e o terminal
   * fica sem prompt até o Ctrl+C. Não há "BUILD SUCCESS" ainda.
   */
  processo?: ProcessoJava;
}

export interface OpcoesDoTerminal {
  sqlite?: MotorSqlJs;
  entrada?: string[];
  limiteDePassos?: number;
  /** As variáveis de ambiente do terminal: o `System.getenv` as lê. */
  env?: Record<string, string>;
  /** Como a internet está para o `HttpClient` do programa. */
  rede?: import('./redeExterna').ModoDaRede;
  /** Os arquivos que o programa escreveu numa execução anterior, fora do código: o log. */
  disco?: Record<string, string>;
}

/* ── O pom.xml ───────────────────────────────────────────────────────── */

interface No {
  nome: string;
  filhos: No[];
  texto: string;
  /** A linha e a coluna logo depois da etiqueta de abertura, que é onde o XmlPull está quando o Maven a lê. */
  linha: number;
  coluna: number;
}

interface ErroDeXml { mensagem: string; linha: number; coluna: number; fimDoArquivo?: boolean }

/**
 * Lê o XML como o MXParser do Maven lê, com as duas mensagens de erro que se
 * cometem editando um `pom.xml` à mão: a etiqueta fechada com outro nome e o
 * arquivo que termina com etiqueta aberta. A descrição da posição — o
 * "TEXT seen ...</dependency>\n  </dependencie>... @17:17" — é a conta do
 * próprio MXParser: o trecho volta até o `<` mais de dez caracteres antes do
 * começo do texto, e nunca mais de 65.
 */
function lerXml(fonte: string): { raiz: No | null; erro: ErroDeXml | null } {
  let i = 0;
  let linha = 1;
  let coluna = 1;
  const avancar = (n: number) => {
    for (let k = 0; k < n; k++) {
      if (fonte[i] === '\n') { linha++; coluna = 1; } else coluna++;
      i++;
    }
  };
  const pilha: No[] = [];
  let raiz: No | null = null;
  let inicioDoTexto = 0;
  let tipo = 'START_DOCUMENT';
  const trecho = (fim: number): string => {
    let inicio = inicioDoTexto;
    if (fim - inicio > 65) inicio = fim - 10;
    let k = inicio + 1;
    while (--k > 0) {
      if (fim - k > 65) break;
      if (fonte[k] === '<' && inicio - k > 10) break;
    }
    const frag = fonte.slice(k, fim);
    return `${k > 0 ? '...' : ''}${frag.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}`;
  };
  const posicao = (fim: number) => `(position: ${tipo} seen ${trecho(fim)}... @${linha}:${coluna})`;

  while (i < fonte.length) {
    if (fonte.startsWith('<!--', i)) {
      const fim = fonte.indexOf('-->', i);
      avancar((fim < 0 ? fonte.length : fim + 3) - i);
      tipo = 'COMMENT';
      continue;
    }
    if (fonte.startsWith('<?', i)) {
      const fim = fonte.indexOf('?>', i);
      avancar((fim < 0 ? fonte.length : fim + 2) - i);
      continue;
    }
    if (fonte[i] === '<' && fonte[i + 1] === '/') {
      const m = /^<\/([A-Za-z_][\w.:-]*)\s*>/.exec(fonte.slice(i));
      const nome = m ? m[1] : '';
      avancar(m ? m[0].length : 2);
      const aberta = pilha[pilha.length - 1];
      if (!aberta || aberta.nome !== nome) {
        const de = aberta ? ` from line ${aberta.linha}` : '';
        return { raiz, erro: { mensagem: `end tag name </${nome}> must match start tag name <${aberta?.nome ?? ''}>${de} ${posicao(i)}`, linha, coluna } };
      }
      pilha.pop();
      tipo = 'END_TAG';
      inicioDoTexto = i;
      continue;
    }
    if (fonte[i] === '<') {
      const m = /^<([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/.exec(fonte.slice(i));
      if (!m) {
        avancar(1);
        return { raiz, erro: { mensagem: `start tag not closed ${posicao(i)}`, linha, coluna } };
      }
      avancar(m[0].length);
      const no: No = { nome: m[1], filhos: [], texto: '', linha, coluna };
      if (pilha.length) pilha[pilha.length - 1].filhos.push(no);
      else raiz ??= no;
      if (!m[3]) pilha.push(no);
      tipo = m[3] ? 'END_TAG' : 'START_TAG';
      inicioDoTexto = i;
      continue;
    }
    const prox = fonte.indexOf('<', i);
    const fim = prox < 0 ? fonte.length : prox;
    const t = fonte.slice(i, fim);
    if (pilha.length) pilha[pilha.length - 1].texto += t;
    /* O texto que o fim do arquivo interrompe não chega a ser evento: o MXParser para no meio dele. */
    if (prox >= 0) {
      inicioDoTexto = i;
      tipo = 'TEXT';
    }
    avancar(fim - i);
  }
  if (pilha.length) {
    const aberta = pilha[pilha.length - 1];
    return { raiz, erro: { mensagem: `no more data available - expected end tag </${aberta.nome}> to close start tag <${aberta.nome}> from line ${aberta.linha}, parser stopped on ${tipo} seen ${trecho(fonte.length)}... @${linha}:${coluna}`, linha, coluna, fimDoArquivo: true } };
  }
  return { raiz, erro: null };
}

const filho = (n: No | undefined, nome: string) => n?.filhos.find(f => f.nome === nome);
const valor = (n: No | undefined, nome: string) => {
  const f = filho(n, nome);
  return f ? f.texto.trim() : null;
};

interface Dependencia {
  grupo: string | null;
  artefato: string | null;
  versao: string | null;
  escopo: string;
  no: No;
}

interface Modelo {
  grupo: string;
  artefato: string;
  versao: string;
  nome: string;
  empacotamento: string;
  propriedades: Record<string, string>;
  dependencias: Dependencia[];
  plugins: { grupo: string; artefato: string; versao: string | null; configuracao: No | undefined }[];
}

function lerModelo(raiz: No): Modelo {
  const props: Record<string, string> = {};
  for (const p of filho(raiz, 'properties')?.filhos ?? []) props[p.nome] = p.texto.trim();
  const interpolar = (s: string | null) => s?.replace(/\$\{([^}]+)\}/g, (m, k: string) => props[k] ?? (k === 'project.version' ? valor(raiz, 'version') ?? m : m)) ?? null;
  return {
    grupo: valor(raiz, 'groupId') ?? '',
    artefato: valor(raiz, 'artifactId') ?? '',
    versao: valor(raiz, 'version') ?? '',
    nome: valor(raiz, 'name') ?? valor(raiz, 'artifactId') ?? '',
    empacotamento: valor(raiz, 'packaging') ?? 'jar',
    propriedades: props,
    dependencias: (filho(raiz, 'dependencies')?.filhos ?? []).filter(d => d.nome === 'dependency').map(d => ({
      grupo: valor(d, 'groupId'),
      artefato: valor(d, 'artifactId'),
      versao: interpolar(valor(d, 'version')),
      escopo: valor(d, 'scope') ?? 'compile',
      no: d,
    })),
    plugins: (filho(filho(raiz, 'build'), 'plugins')?.filhos ?? []).filter(p => p.nome === 'plugin').map(p => ({
      grupo: valor(p, 'groupId') ?? 'org.apache.maven.plugins',
      artefato: valor(p, 'artifactId') ?? '',
      versao: valor(p, 'version'),
      configuracao: filho(p, 'configuration'),
    })),
  };
}

/** As dependências que o `pom.xml` declara, como o Maven as leria; vazio se o XML não fecha. */
export function dependenciasDoPom(pom: string): { grupo: string | null; artefato: string | null; versao: string | null; escopo: string }[] {
  const { raiz, erro } = lerXml(pom);
  if (erro || !raiz) return [];
  return lerModelo(raiz).dependencias.map(({ grupo, artefato, versao, escopo }) => ({ grupo, artefato, versao, escopo }));
}

/* ── A saída ─────────────────────────────────────────────────────────── */

class Saida {
  terminal: LinhaDoTerminal[] = [];
  constructor(public quieto: boolean) {}
  escrever(k: 'out' | 'err', t: string) {
    if (!t) return;
    const ult = this.terminal[this.terminal.length - 1];
    if (ult && ult.k === k) ult.t += t;
    else this.terminal.push({ k, t });
  }
  info(t = '') { if (!this.quieto) this.escrever('out', `[INFO] ${t}\n`); }
  aviso(t = '') { if (!this.quieto) this.escrever('out', `[WARNING] ${t}\n`); }
  erro(t = '') { this.escrever('out', `[ERROR] ${t}\n`); }
  cru(t: string) { if (!this.quieto) this.escrever('out', t.endsWith('\n') ? t : `${t}\n`); }
}

const centrar = (texto: string) => {
  const esq = Math.floor((72 - texto.length) / 2);
  return `${'-'.repeat(esq)}${texto}${'-'.repeat(72 - texto.length - esq)}`;
};

function rodape(s: Saida, ajudas: string[]) {
  s.erro();
  s.erro('To see the full stack trace of the errors, re-run Maven with the -e switch.');
  s.erro('Re-run Maven using the -X switch to enable full debug logging.');
  s.erro();
  s.erro('For more information about the errors and possible solutions, please read the following articles:');
  ajudas.forEach((a, i) => s.erro(`[Help ${i + 1}] http://cwiki.apache.org/confluence/display/MAVEN/${a}`));
}

function falhou(s: Saida) {
  s.info(LINHA);
  s.info('BUILD FAILURE');
  s.info(LINHA);
  s.info(LINHA);
}

function deuCerto(s: Saida) {
  s.info(LINHA);
  s.info('BUILD SUCCESS');
  s.info(LINHA);
  s.info(LINHA);
}

const FRASE_DAS_FASES = `Available lifecycle phases are: ${TODAS_AS_FASES.join(', ')}.`;
const FORMATO_DO_OBJETIVO = 'You must specify a valid lifecycle phase or a goal in the format <plugin-prefix>:<goal> or <plugin-group-id>:<plugin-artifact-id>[:<plugin-version>]:<goal>.';

/* ── O comando ───────────────────────────────────────────────────────── */

interface Argumentos {
  objetivos: string[];
  quieto: boolean;
  versao: boolean;
  propriedades: Record<string, string>;
  desconhecido: string | null;
}

function lerArgumentos(args: string[]): Argumentos {
  const a: Argumentos = { objetivos: [], quieto: false, versao: false, propriedades: {}, desconhecido: null };
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    if (x === '-q' || x === '--quiet') a.quieto = true;
    else if (x === '-B' || x === '--batch-mode' || x === '--no-transfer-progress' || x === '-ntp') { /* sem efeito aqui */ }
    else if (x === '-v' || x === '--version') a.versao = true;
    else if (x.startsWith('-D')) {
      const par = x.length > 2 ? x.slice(2) : args[++i] ?? '';
      const igual = par.indexOf('=');
      if (igual < 0) a.propriedades[par] = 'true';
      else a.propriedades[par.slice(0, igual)] = par.slice(igual + 1);
    } else if (x.startsWith('-')) a.desconhecido ??= x;
    else a.objetivos.push(x);
  }
  return a;
}

const limite = (projeto: ProjetoMaven, s: Saida, frase: string): ResultadoDoTerminal => {
  s.escrever('err', `[simulador] ${frase}\n`);
  return { terminal: s.terminal, codigo: 1, projeto, limite: frase };
};

/** `mvn` com os argumentos que vieram depois dele. */
export function rodarMaven(projetoDeAntes: ProjetoMaven, args: string[], opcoes: OpcoesDoTerminal = {}): ResultadoDoTerminal {
  const projeto: ProjetoMaven = { ...projetoDeAntes, arquivos: { ...projetoDeAntes.arquivos }, bancos: { ...projetoDeAntes.bancos }, baixados: [...projetoDeAntes.baixados] };
  const a = lerArgumentos(args);
  const s = new Saida(a.quieto);
  if (a.desconhecido) return limite(projeto, s, `O simulador não conhece a opção ${a.desconhecido} do Maven. As que ele entende são -q, -B, -v e -D.`);
  if (a.versao) {
    s.escrever('out', 'Apache Maven 3.9.11 (3e54c93a704957b63ee3494413a2b544fd3d825b)\nMaven home: /opt/maven\nJava version: 21.0.9, vendor: Eclipse Adoptium, runtime: /usr/lib/jvm/temurin-21-jdk-amd64\nDefault locale: pt_BR, platform encoding: UTF-8\nOS name: "linux", version: "6.8.0", arch: "amd64", family: "unix"\n');
    return { terminal: s.terminal, codigo: 0, projeto, limite: null };
  }

  s.info('Scanning for projects...');
  if (!('pom.xml' in projeto.arquivos)) {
    falhou(s);
    s.erro(`The goal you specified requires a project to execute but there is no POM in this directory (${RAIZ_DO_PROJETO_JAVA}). Please verify you invoked Maven from the correct directory. -> [Help 1]`);
    rodape(s, ['MissingProjectException']);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }
  const pom = projeto.arquivos['pom.xml'];
  const { raiz, erro } = lerXml(pom);
  if (erro || !raiz) {
    /* O XML que termina no meio é "Non-readable", sem linha nem coluna; o que fecha a etiqueta errada é "Non-parseable". */
    const fimDoArquivo = !!erro?.fimDoArquivo;
    const base = erro ? `${fimDoArquivo ? 'Non-readable' : 'Non-parseable'} POM ${RAIZ_DO_PROJETO_JAVA}/pom.xml: ${erro.mensagem}` : `Non-readable POM ${RAIZ_DO_PROJETO_JAVA}/pom.xml: input contained no data`;
    const msg = fimDoArquivo || !erro ? base : `${base}  @ line ${erro.linha}, column ${erro.coluna}`;
    s.erro('[ERROR] Some problems were encountered while processing the POMs:');
    s.escrever('out', `[FATAL] ${msg}${fimDoArquivo || !erro ? ' @ ' : ''}\n @ \n`);
    s.erro('The build could not read 1 project -> [Help 1]');
    s.erro('  ');
    s.erro(`  The project  (${RAIZ_DO_PROJETO_JAVA}/pom.xml) has 1 error`);
    s.erro(fimDoArquivo || !erro ? `    ${msg}` : `    ${msg} -> [Help 2]`);
    rodape(s, fimDoArquivo || !erro ? ['ProjectBuildingException'] : ['ProjectBuildingException', 'ModelParseException']);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }
  const m = lerModelo(raiz);
  if (m.empacotamento !== 'jar') return limite(projeto, s, `O simulador só empacota projetos jar, e este pede ${m.empacotamento}.`);

  /* Os problemas do modelo, na ordem em que o Maven os acha. */
  const erros: string[] = [];
  for (const d of m.dependencias) {
    const id = `${d.grupo}:${d.artefato}:jar`;
    if (!d.versao) erros.push(`'dependencies.dependency.version' for ${id} is missing. @ line ${d.no.linha}, column ${d.no.coluna}`);
  }
  if (erros.length) {
    s.erro('[ERROR] Some problems were encountered while processing the POMs:');
    for (const e of erros) s.erro(e);
    s.escrever('out', ' @ \n');
    s.erro('The build could not read 1 project -> [Help 1]');
    s.erro('  ');
    s.erro(`  The project ${m.grupo}:${m.artefato}:${m.versao} (${RAIZ_DO_PROJETO_JAVA}/pom.xml) has ${erros.length} error${erros.length === 1 ? '' : 's'}`);
    for (const e of erros) s.erro(`    ${e}`);
    rodape(s, ['ProjectBuildingException']);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }
  const avisos: string[] = [];
  const vistas = new Map<string, Dependencia>();
  const deps: Dependencia[] = [];
  for (const d of m.dependencias) {
    const id = `${d.grupo}:${d.artefato}:jar`;
    const antes = vistas.get(id);
    if (antes) {
      const versoes = antes.versao === d.versao ? `duplicate declaration of version ${d.versao}` : `version ${antes.versao} vs ${d.versao}`;
      avisos.push(`'dependencies.dependency.(groupId:artifactId:type:classifier)' must be unique: ${id} -> ${versoes} @ line ${d.no.linha}, column ${d.no.coluna}`);
      continue;
    }
    vistas.set(id, d);
    deps.push(d);
  }
  if (avisos.length) {
    s.aviso();
    s.aviso(`Some problems were encountered while building the effective model for ${m.grupo}:${m.artefato}:jar:${m.versao}`);
    for (const x of avisos) s.aviso(x);
    s.aviso();
    s.aviso('It is highly recommended to fix these problems because they threaten the stability of your build.');
    s.aviso();
    s.aviso('For this reason, future Maven versions might no longer support building such malformed projects.');
    s.aviso();
  }

  if (a.objetivos.length === 0) {
    falhou(s);
    s.erro(`No goals have been specified for this build. ${FORMATO_DO_OBJETIVO} ${FRASE_DAS_FASES} -> [Help 1]`);
    rodape(s, ['NoGoalSpecifiedException']);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }

  s.info();
  s.info(centrar(`< ${m.grupo}:${m.artefato} >`));
  s.info(`Building ${m.nome} ${m.versao}`);
  s.info('  from pom.xml');
  s.info(centrar(`[ ${m.empacotamento} ]`));

  /* O plano: cada objetivo vira as execuções que ele dispara. */
  const plano: Execucao[] = [];
  for (const o of a.objetivos) {
    if (o.includes(':')) {
      const [prefixo, objetivo] = o.split(':');
      if (prefixo === 'exec' && objetivo === 'java') plano.push({ plugin: 'exec', objetivo: 'java', id: 'default-cli' });
      else if (prefixo === 'dependency' && objetivo === 'tree') plano.push({ plugin: 'dependency', objetivo: 'tree', id: 'default-cli' });
      else return limite(projeto, s, `O simulador não roda ${o}. Os objetivos de plugin que ele conhece são exec:java e dependency:tree.`);
      continue;
    }
    if (FASES_SITE.includes(o)) return limite(projeto, s, 'O simulador não gera o site do projeto.');
    const ciclo = FASES_LIMPEZA.includes(o) ? FASES_LIMPEZA : FASES_PADRAO.includes(o) ? FASES_PADRAO : null;
    if (!ciclo) {
      falhou(s);
      s.erro(`Unknown lifecycle phase "${o}". ${FORMATO_DO_OBJETIVO} ${FRASE_DAS_FASES} -> [Help 1]`);
      rodape(s, ['LifecyclePhaseNotFoundException']);
      return { terminal: s.terminal, codigo: 1, projeto, limite: null };
    }
    if (o === 'deploy') return limite(projeto, s, 'O simulador não publica em repositório remoto: o deploy precisa de um servidor que o clube não tem.');
    for (const f of ciclo.slice(0, ciclo.indexOf(o) + 1)) if (LIGACOES[f]) plano.push(LIGACOES[f]);
  }

  const versaoDoPlugin = (p: string) => m.plugins.find(x => x.artefato === PLUGINS[p].artefato)?.versao ?? PLUGINS[p].versao;
  const java = m.propriedades['maven.compiler.release'] ?? (m.propriedades['maven.compiler.source'] === m.propriedades['maven.compiler.target'] ? m.propriedades['maven.compiler.source'] : undefined);
  const semCodificacao = !m.propriedades['project.build.sourceEncoding'];
  let resolvidas = false;

  for (const ex of plano) {
    const precisaDeDependencias = ex.plugin !== 'clean';
    if (precisaDeDependencias && !resolvidas) {
      const r = resolver(projeto, s, m, deps);
      if (r) return r;
      resolvidas = true;
    }
    if (ex.plugin === 'compiler' && ex.objetivo === 'compile' && java !== '21') {
      return limite(projeto, s, 'As lições desta vereda compilam Java 21: ponha <maven.compiler.release>21</maven.compiler.release> nas <properties> do pom.xml. Sem ela, o Maven compila como Java 8, e o simulador só conhece o 21.');
    }
    s.info();
    s.info(`--- ${ex.plugin}:${versaoDoPlugin(ex.plugin)}:${ex.objetivo} (${ex.id}) @ ${m.artefato} ---`);
    const r = executar(ex, projeto, s, m, deps, a, opcoes, semCodificacao, versaoDoPlugin);
    if (r) return r;
  }
  deuCerto(s);
  return { terminal: s.terminal, codigo: 0, projeto, limite: null };
}

/** Baixa o que o `pom.xml` pede e ainda não está no repositório local. */
function resolver(projeto: ProjetoMaven, s: Saida, m: Modelo, deps: Dependencia[]): ResultadoDoTerminal | null {
  for (const d of deps) {
    const coord = `${d.grupo}:${d.artefato}:${d.versao}`;
    const caminho = `${CENTRAL}/${d.grupo!.replace(/\./g, '/')}/${d.artefato}/${d.versao}/${d.artefato}-${d.versao}`;
    const k = conhecida(d);
    const ehSqlite = d.grupo === 'org.xerial' && d.artefato === 'sqlite-jdbc';
    const parecido = ehSqlite || (d.grupo === 'org.xerial' || /sqlite/i.test(d.artefato ?? '') || d.grupo === 'io.javalin' || d.grupo === 'org.slf4j' || /^com\.fasterxml\.jackson/.test(d.grupo ?? '') || /^org\.junit/.test(d.grupo ?? ''));
    if (k && d.versao === k.versao) {
      if (!projeto.baixados.includes(coord)) {
        s.info(`Downloading from central: ${caminho}.pom`);
        s.info(`Downloaded from central: ${caminho}.pom (19 kB at 512 kB/s)`);
        s.info(`Downloading from central: ${caminho}.jar`);
        s.info(`Downloaded from central: ${caminho}.jar (${k.tamanho} at 38 MB/s)`);
        projeto.baixados.push(coord);
      }
      continue;
    }
    if (ehSqlite && VERSOES_DO_SQLITE_JDBC.includes(d.versao!)) {
      return limite(projeto, s, `O repositório deste computador só tem o sqlite-jdbc ${VERSAO_DO_SQLITE_JDBC}, que é o das lições. A versão ${d.versao} existe na Central, mas o simulador não a imita.`);
    }
    if (k && !ehSqlite) {
      return limite(projeto, s, `O repositório deste computador só tem o ${k.artefato} ${k.versao}, que é o das lições. Se a versão ${d.versao} existe na Central, o simulador não a imita.`);
    }
    if (!parecido) {
      const lista = DEPENDENCIAS_CONHECIDAS.map(x => `${x.grupo}:${x.artefato}:${x.versao}`).join(', ');
      return limite(projeto, s, `O repositório deste computador só tem as dependências que as lições usam: ${lista}. ${d.grupo}:${d.artefato} não se baixa aqui.`);
    }
    s.info(`Downloading from central: ${caminho}.pom`);
    s.aviso(`The POM for ${d.grupo}:${d.artefato}:jar:${d.versao} is missing, no dependency information available`);
    s.info(`Downloading from central: ${caminho}.jar`);
    falhou(s);
    s.erro(`Failed to execute goal on project ${m.artefato}: Could not resolve dependencies for project ${m.grupo}:${m.artefato}:jar:${m.versao}`);
    s.erro(`dependency: ${d.grupo}:${d.artefato}:jar:${d.versao} (${d.escopo})`);
    s.erro(`\tCould not find artifact ${d.grupo}:${d.artefato}:jar:${d.versao} in central (${CENTRAL})`);
    s.erro('-> [Help 1]');
    rodape(s, ['DependencyResolutionException']);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }
  return null;
}

function fontesDe(projeto: ProjetoMaven, pasta: string): Record<string, string> {
  const r: Record<string, string> = {};
  for (const [n, f] of Object.entries(projeto.arquivos)) if (n.startsWith(`${pasta}/`) && n.endsWith('.java')) r[n] = f;
  return r;
}

const absoluto = (fontes: Record<string, string>) =>
  Object.fromEntries(Object.entries(fontes).map(([n, f]) => [`${RAIZ_DO_PROJETO_JAVA}/${n}`, f]));

function executar(
  ex: Execucao, projeto: ProjetoMaven, s: Saida, m: Modelo, deps: Dependencia[], a: Argumentos,
  opcoes: OpcoesDoTerminal, semCodificacao: boolean, versaoDoPlugin: (p: string) => string,
): ResultadoDoTerminal | null {
  switch (`${ex.plugin}:${ex.objetivo}`) {
    case 'clean:clean':
      if (projeto.alvo) s.info(`Deleting ${RAIZ_DO_PROJETO_JAVA}/target`);
      projeto.alvo = null;
      return null;
    case 'resources:resources':
    case 'resources:testResources': {
      if (semCodificacao) s.aviso('Using platform encoding (UTF-8 actually) to copy filtered resources, i.e. build is platform dependent!');
      const pasta = ex.objetivo === 'resources' ? 'src/main/resources' : 'src/test/resources';
      const n = Object.keys(projeto.arquivos).filter(x => x.startsWith(`${pasta}/`)).length;
      if (n) s.info(`Copying ${n} resource${n === 1 ? '' : 's'} from ${pasta} to target/${ex.objetivo === 'resources' ? 'classes' : 'test-classes'}`);
      else s.info(`skip non existing resourceDirectory ${RAIZ_DO_PROJETO_JAVA}/${pasta}`);
      projeto.alvo ??= { classes: null, jar: null };
      return null;
    }
    case 'compiler:compile':
      return compilar(projeto, s, m, deps, semCodificacao);
    case 'compiler:testCompile':
      return compilar(projeto, s, m, deps, semCodificacao, true);
    case 'surefire:test':
      return rodarTestes(projeto, s, m, deps, opcoes);
    case 'jar:jar': {
      const classes = projeto.alvo?.classes ?? {};
      const principal = mainClassDoJar(m);
      const jar = projeto.alvo?.jar;
      const igual = jar && jar.principal === principal && JSON.stringify(jar.classes) === JSON.stringify(classes);
      if (!igual) {
        if (!Object.keys(classes).length) s.aviso('JAR will be empty - no content was marked for inclusion!');
        s.info(`Building jar: ${RAIZ_DO_PROJETO_JAVA}/target/${m.artefato}-${m.versao}.jar`);
        projeto.alvo = { classes: projeto.alvo?.classes ?? null, jar: { classes, principal } };
      }
      return null;
    }
    case 'install:install': {
      const destino = `${REPOSITORIO_LOCAL}/${m.grupo.replace(/\./g, '/')}/${m.artefato}/${m.versao}/${m.artefato}-${m.versao}`;
      s.info(`Installing ${RAIZ_DO_PROJETO_JAVA}/pom.xml to ${destino}.pom`);
      s.info(`Installing ${RAIZ_DO_PROJETO_JAVA}/target/${m.artefato}-${m.versao}.jar to ${destino}.jar`);
      return null;
    }
    case 'dependency:tree': {
      s.info(`${m.grupo}:${m.artefato}:jar:${m.versao}`);
      const vistos = new Set<string>();
      const nos: [string, No2[], string][] = deps.map(d => [`${d.grupo}:${d.artefato}:${d.versao}`, conhecida(d)?.versao === d.versao ? conhecida(d)!.arvore : [], d.escopo]);
      for (const [c] of nos) vistos.add(c.split(':').slice(0, 2).join(':'));
      const escrever = (lista: [string, No2[], string][], prefixo: string) => {
        lista.forEach(([coord, filhos, escopo], i) => {
          const ultimo = i === lista.length - 1;
          const [g, a, v] = coord.split(':');
          s.info(`${prefixo}${ultimo ? '\\-' : '+-'} ${g}:${a}:jar:${v}:${escopo}`);
          const novos = filhos.filter(([f]) => {
            const id = f.split(':').slice(0, 2).join(':');
            if (vistos.has(id)) return false;
            vistos.add(id);
            return true;
          }).map(([f, n]) => [f, n, escopo] as [string, No2[], string]);
          escrever(novos, `${prefixo}${ultimo ? '   ' : '|  '}`);
        });
      };
      escrever(nos, '');
      return null;
    }
    case 'exec:java':
      return execJava(projeto, s, m, deps, a, opcoes, versaoDoPlugin('exec'));
  }
  return null;
}

function mainClassDoJar(m: Modelo): string | null {
  const p = m.plugins.find(x => x.artefato === 'maven-jar-plugin');
  const c = filho(filho(filho(p?.configuracao, 'archive'), 'manifest'), 'mainClass');
  return c ? c.texto.trim() : null;
}

/** As saídas desta execução do Maven que recompilaram o código principal: o `testCompile` seguinte diz "changed dependency". */
const recompilouPrincipal = new WeakSet<Saida>();

function compilar(projeto: ProjetoMaven, s: Saida, m: Modelo, deps: Dependencia[], semCodificacao: boolean, testes = false): ResultadoDoTerminal | null {
  const fontes = fontesDe(projeto, testes ? 'src/test/java' : 'src/main/java');
  const nomes = Object.keys(fontes);
  projeto.alvo ??= { classes: null, jar: null };
  if (!nomes.length) {
    s.info('No sources to compile');
    return null;
  }
  const antes = testes ? projeto.alvo.testes ?? null : projeto.alvo.classes;
  const dependenciaMudou = testes && recompilouPrincipal.has(s);
  const mudou = !!antes && nomes.some(n => antes[n] !== fontes[n]);
  const sumiu = !!antes && Object.keys(antes).some(n => !(n in fontes));
  if (antes && !mudou && !sumiu && !dependenciaMudou) {
    s.info('Nothing to compile - all classes are up to date.');
    return null;
  }
  s.info(dependenciaMudou ? 'Recompiling the module because of changed dependency.'
    : !antes || mudou ? 'Recompiling the module because of changed source code.' : 'Recompiling the module because of added or removed source files.');
  if (semCodificacao) s.aviso('File encoding has not been set, using platform encoding UTF-8, i.e. build is platform dependent!');
  s.info(`Compiling ${nomes.length} source file${nomes.length === 1 ? '' : 's'} with javac [debug release 21] to target/${testes ? 'test-classes' : 'classes'}`);
  const principais = testes ? projeto.alvo.classes ?? {} : {};
  const juntos = { ...principais, ...fontes };
  const cp = classpathDe(deps, testes ? ['compile', 'provided', 'runtime', 'test'] : ['compile', 'provided']);
  const c = comNomesQualificados(() => compilarJava(absoluto(juntos), cp));
  if (c.limite) return limite(projeto, s, c.limite);
  if (c.ok) {
    if (testes) projeto.alvo.testes = fontes;
    else {
      projeto.alvo.classes = fontes;
      recompilouPrincipal.add(s);
    }
    return null;
  }
  if (testes) projeto.alvo.testes = null;
  else projeto.alvo.classes = null;
  const linhas = c.problemas.map(p => {
    const { linha, coluna } = linhaEColuna(absoluto(juntos)[p.arquivo] ?? '', p.pos);
    const [cabeca, ...resto] = p.mensagem.split('\n');
    return [`${p.arquivo}:[${linha},${coluna}] ${cabeca}`, ...resto];
  });
  if (c.analise?.simplificada) s.info('Some messages have been simplified; recompile with -Xdiags:verbose to get full output');
  s.info(LINHA_CURTA);
  s.erro('COMPILATION ERROR : ');
  s.info(LINHA_CURTA);
  for (const [cabeca, ...resto] of linhas) {
    s.erro(cabeca);
    for (const r of resto) s.cru(r);
  }
  s.info(linhas.length === 1 ? '1 error' : `${linhas.length} errors `);
  s.info(LINHA_CURTA);
  falhou(s);
  const objetivo = testes ? 'testCompile (default-testCompile)' : 'compile (default-compile)';
  s.erro(`Failed to execute goal org.apache.maven.plugins:maven-compiler-plugin:3.13.0:${objetivo} on project ${m.artefato}: Compilation failure${linhas.length > 1 ? ': Compilation failure: ' : ''}`);
  for (const l of linhas) for (const x of l) s.erro(x);
  s.erro('-> [Help 1]');
  rodape(s, ['MojoFailureException']);
  return { terminal: s.terminal, codigo: 1, projeto, limite: null };
}

/** O surefire com o provedor do JUnit Platform: o relatório de cada classe, o resumo e o BUILD. */
function rodarTestes(projeto: ProjetoMaven, s: Saida, m: Modelo, deps: Dependencia[], opcoes: OpcoesDoTerminal): ResultadoDoTerminal | null {
  const testes = projeto.alvo?.testes;
  if (!testes || !Object.keys(testes).length) {
    s.info('No tests to run.');
    return null;
  }
  if (!classpathDe(deps, ['test', 'compile']).junit) {
    s.info('No tests to run.');
    return null;
  }
  const cp = classpathDe(deps, ['compile', 'provided', 'runtime', 'test']);
  const c = compilarJava(absoluto({ ...(projeto.alvo?.classes ?? {}), ...testes }), cp);
  if (!c.analise) return null;
  const doTeste = new Set(Object.keys(testes).map(n => n.replace(/^src\/test\/java\//, '').replace(/\.java$/, '').replace(/\//g, '.')));
  const classesDeTeste = c.analise.doUsuario.filter(k => doTeste.has(k.binario.split('$')[0])).map(k => k.binario);
  const r = rodarTestesJUnit(c.analise, {
    classesDeTeste, bancos: projeto.bancos, pastas: pastasDo(projeto), env: opcoes.env, raiz: RAIZ_DO_PROJETO_JAVA, limiteDePassos: opcoes.limiteDePassos,
  });
  s.info('Using auto detected provider org.apache.maven.surefire.junitplatform.JUnitPlatformProvider');
  s.info();
  s.info('-------------------------------------------------------');
  s.info(' T E S T S');
  s.info('-------------------------------------------------------');
  if (r.saida) s.escrever('out', r.saida);
  let total = 0;
  let falhas = 0;
  let erros = 0;
  const resumos: { falhas: string[]; erros: string[] } = { falhas: [], erros: [] };
  for (const k of r.porClasse) {
    s.info(`Running ${k.classe}`);
    const f = k.testes.filter(t => t.tipo === 'falhou').length;
    const e = k.testes.filter(t => t.tipo === 'erro').length;
    total += k.testes.length;
    falhas += f;
    erros += e;
    const linha = `Tests run: ${k.testes.length}, Failures: ${f}, Errors: ${e}, Skipped: 0, Time elapsed: 0.042 s`;
    if (f || e) {
      s.erro(`${linha} <<< FAILURE! -- in ${k.classe}`);
      for (const t of k.testes.filter(x => x.tipo !== 'passou')) {
        s.erro(`${t.classe}.${t.metodo} -- Time elapsed: 0.003 s <<< ${t.tipo === 'falhou' ? 'FAILURE' : 'ERROR'}!`);
        s.cru(`${t.rastro!.replace(/\n$/, '')}\n\n`);
        (t.tipo === 'falhou' ? resumos.falhas : resumos.erros).push(t.resumo!);
      }
    } else s.info(`${linha} -- in ${k.classe}`);
  }
  s.info();
  s.info('Results:');
  s.info();
  if (resumos.falhas.length) {
    s.erro('Failures: ');
    for (const x of resumos.falhas.sort()) s.erro(`  ${x}`);
  }
  if (resumos.erros.length) {
    s.erro('Errors: ');
    for (const x of resumos.erros.sort()) s.erro(`  ${x}`);
  }
  if (resumos.falhas.length || resumos.erros.length) s.info();
  const contas = `Tests run: ${total}, Failures: ${falhas}, Errors: ${erros}, Skipped: 0`;
  if (falhas || erros) s.erro(contas);
  else s.info(contas);
  s.info();
  if (!falhas && !erros) return null;
  falhou(s);
  s.erro(`Failed to execute goal org.apache.maven.plugins:maven-surefire-plugin:3.2.5:test (default-test) on project ${m.artefato}: There are test failures.`);
  s.erro();
  s.erro(`Please refer to ${RAIZ_DO_PROJETO_JAVA}/target/surefire-reports for the individual test results.`);
  s.erro('Please refer to dump files (if any exist) [date].dump, [date]-jvmRun[N].dump and [date].dumpstream.');
  s.erro('-> [Help 1]');
  rodape(s, ['MojoFailureException']);
  return { terminal: s.terminal, codigo: 1, projeto, limite: null };
}

/** Separa os argumentos do `-Dexec.args` como o plugin separa: por espaço, com aspas juntando. */
function argumentosDoPrograma(t: string | undefined): string[] {
  if (!t) return [];
  return [...t.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(x => x[1] ?? x[2] ?? x[3]);
}

function execJava(projeto: ProjetoMaven, s: Saida, m: Modelo, deps: Dependencia[], a: Argumentos, opcoes: OpcoesDoTerminal, versao: string): ResultadoDoTerminal | null {
  const plugin = m.plugins.find(x => x.artefato === 'exec-maven-plugin');
  const principal = a.propriedades['exec.mainClass'] ?? valor(plugin?.configuracao, 'mainClass') ?? m.propriedades['exec.mainClass'];
  const falha = (msg: string, ajuda = 'MojoExecutionException') => {
    falhou(s);
    s.erro(`Failed to execute goal org.codehaus.mojo:exec-maven-plugin:${versao}:java (default-cli) on project ${m.artefato}: ${msg} -> [Help 1]`);
    rodape(s, [ajuda]);
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  };
  /* A frase mudou no 3.6.0 do plugin; antes dele ela nomeava o objetivo inteiro. */
  const [maior, menor] = versao.split('.').map(Number);
  const novo = maior > 3 || (maior === 3 && menor >= 6);
  if (!principal) return novo ? falha("The parameter 'mainClass' is missing or invalid") : falha(`The parameters 'mainClass' for goal org.codehaus.mojo:exec-maven-plugin:${versao}:java are missing or invalid`, 'PluginParameterException');
  const classes = projeto.alvo?.classes;
  const cp: Classpath = classpathDe(deps, ['compile', 'runtime', 'provided']);
  const compilacao = classes ? compilarJava(absoluto(classes), cp) : null;
  if (!compilacao?.analise || !acharPrincipal(compilacao.analise, principal)) {
    s.aviso();
    s.cru(`java.lang.ClassNotFoundException: ${principal}`);
    return falha(`An exception occurred while executing the Java class. ${principal}`);
  }
  const args = argumentosDoPrograma(a.propriedades['exec.args']);
  let escapou: { obj: Obj; ex: Executor } | null = null;
  let exitPedido = false;
  const r = rodarCompilado(compilacao, {
    principal, entrada: opcoes.entrada, sqlite: opcoes.sqlite, bancos: projeto.bancos, raiz: RAIZ_DO_PROJETO_JAVA,
    pastas: pastasDo(projeto), limiteDePassos: opcoes.limiteDePassos, argumentos: args,
    classpath: cp, threadPrincipal: `${principal}.main()`, env: opcoes.env, rede: opcoes.rede,
    arquivos: new Map(Object.entries(opcoes.disco ?? {})),
  }, ex => {
    ex.naoTratada = obj => { escapou = { obj, ex }; };
    ex.aoSair = () => { exitPedido = true; };
  });
  projeto.bancos = r.bancos;
  for (const t of r.terminal) s.escrever(t.k, t.t);
  if (r.processo) return { terminal: s.terminal, codigo: 0, projeto, limite: null, processo: r.processo };
  if (r.limiteDePassos) return { terminal: s.terminal, codigo: 130, projeto, limite: null, limiteDePassos: true };
  if (exitPedido) return { terminal: s.terminal, codigo: r.codigo, projeto, limite: null };
  if (escapou) {
    const { obj, ex } = escapou as { obj: Obj; ex: Executor };
    s.aviso();
    s.cru(ex.textoDoRastro(obj, null, true));
    const msg = ex.campo(obj, 'java.lang.Throwable', 'detailMessage');
    return falha(`An exception occurred while executing the Java class. ${msg === null ? 'null' : String(msg)}`);
  }
  return null;
}

function pastasDo(projeto: ProjetoMaven): string[] {
  const p = new Set<string>(['target']);
  for (const n of Object.keys(projeto.arquivos)) {
    const partes = n.split('/');
    for (let i = 1; i < partes.length; i++) p.add(partes.slice(0, i).join('/'));
  }
  return [...p];
}

/* ── O `java` do terminal ────────────────────────────────────────────── */

const JAR_DO_SQLITE = `org/xerial/sqlite-jdbc/${VERSAO_DO_SQLITE_JDBC}/sqlite-jdbc-${VERSAO_DO_SQLITE_JDBC}.jar`;

/**
 * `java -cp ... Classe` e `java -jar arquivo.jar`, a partir da pasta do
 * projeto. O que roda é o que está no `target` — o retrato da última
 * compilação —, e o driver só está lá se o `-cp` apontar o jar dele no
 * repositório local.
 */
export function rodarJavaNoProjeto(projetoDeAntes: ProjetoMaven, args: string[], opcoes: OpcoesDoTerminal = {}): ResultadoDoTerminal {
  const projeto: ProjetoMaven = { ...projetoDeAntes, bancos: { ...projetoDeAntes.bancos } };
  const s = new Saida(false);
  let cp = '.';
  let jar: string | null = null;
  let i = 0;
  for (; i < args.length; i++) {
    const x = args[i];
    if (x === '-cp' || x === '-classpath' || x === '--class-path') cp = args[++i] ?? '';
    else if (x === '-jar') { jar = args[++i] ?? ''; i++; break; }
    else if (x.startsWith('-D')) continue;
    else if (x.startsWith('-')) return limite(projeto, s, `O simulador não conhece a opção ${x} do java.`);
    else break;
  }
  let principal: string | null = jar ? null : args[i++] ?? null;
  const argumentos = args.slice(i);
  let classes: Record<string, string> | null = null;
  let sqlite = false;
  if (jar !== null) {
    const pom = lerXml(projeto.arquivos['pom.xml'] ?? '').raiz;
    const modelo = pom ? lerModelo(pom) : null;
    const nomeDoJar = modelo ? `target/${modelo.artefato}-${modelo.versao}.jar` : null;
    const j = projeto.alvo?.jar;
    if (!j || jar.replace(/^\.\//, '') !== nomeDoJar) {
      s.escrever('err', `Error: Unable to access jarfile ${jar}\n`);
      return { terminal: s.terminal, codigo: 1, projeto, limite: null };
    }
    if (!j.principal) {
      s.escrever('err', `nenhum atributo de manifesto principal em ${jar}\n`);
      return { terminal: s.terminal, codigo: 1, projeto, limite: null };
    }
    principal = j.principal;
    classes = j.classes;
  } else {
    if (!principal) return limite(projeto, s, 'Diga qual classe rodar: java -cp target/classes clube.App');
    const pom = lerXml(projeto.arquivos['pom.xml'] ?? '').raiz;
    const modelo = pom ? lerModelo(pom) : null;
    /* O jar no caminho de classes vale como a pasta: é como se roda o jar que não diz onde está o main. */
    const nomeDoJar = modelo ? `target/${modelo.artefato}-${modelo.versao}.jar` : null;
    for (const e of cp.split(':')) {
      const x = e.replace(/^\.\//, '').replace(/\/$/, '');
      if (x === 'target/classes' || x === `${RAIZ_DO_PROJETO_JAVA}/target/classes`) classes = projeto.alvo?.classes ?? null;
      else if (nomeDoJar && (x === nomeDoJar || x === `${RAIZ_DO_PROJETO_JAVA}/${nomeDoJar}`) && projeto.alvo?.jar) classes = projeto.alvo.jar.classes;
      else if ((x.endsWith(JAR_DO_SQLITE)) && projeto.baixados.includes(`org.xerial:sqlite-jdbc:${VERSAO_DO_SQLITE_JDBC}`)) sqlite = true;
    }
  }
  const compilacao: Compilacao | null = classes ? compilarJava(absoluto(classes), { sqliteJdbc: sqlite }) : null;
  if (!compilacao?.analise || !acharPrincipal(compilacao.analise, principal!)) {
    s.escrever('err', classeNaoEncontrada(principal!));
    return { terminal: s.terminal, codigo: 1, projeto, limite: null };
  }
  const r = rodarCompilado(compilacao, {
    principal: principal!, entrada: opcoes.entrada, sqlite: opcoes.sqlite, bancos: projeto.bancos, raiz: RAIZ_DO_PROJETO_JAVA,
    pastas: pastasDo(projeto), limiteDePassos: opcoes.limiteDePassos, argumentos,
  });
  projeto.bancos = r.bancos;
  for (const t of r.terminal) s.escrever(t.k, t.t);
  return { terminal: s.terminal, codigo: r.codigo, projeto, limite: null, limiteDePassos: r.limiteDePassos };
}

/** O texto inteiro do terminal, saída e erro na ordem em que saíram. */
export const textoDoTerminal = (t: LinhaDoTerminal[]) => t.map(x => x.t).join('');
