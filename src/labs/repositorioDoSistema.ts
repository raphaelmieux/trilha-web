/**
 * O computador da lição das versões da CC-SI005: o repositório da busca, na
 * linguagem que a pessoa escolheu.
 *
 * ── É o programa que a pessoa acabou de escrever ─────────────────────────
 * Cada commit de código é uma etapa das lições de construção — as opções, a
 * leitura do arquivo, o erro tratado, a tabela de dispersão, a memória
 * devolvida —, com o texto daquela etapa, e os textos que as lições pediram
 * (o ESTRUTURA.md e o MEDICAO.md) entram como a referência os escreve. Um
 * projeto à parte para o terminal ensinaria que versionar acontece num
 * programa de mentira; é a decisão da CC006, da CC-FE007, da CC-MB005 e da
 * CC-BE006, pelo motivo escrito lá.
 *
 * ── Quinze commits em quatro dias, e cinco mudanças no quinto ────────────
 * O requisito 6 pede vinte em cinco dias. A conta é a da CC-MB005 e da
 * CC-BE006: um commit por mudança, mais o do README, chega aos vinte e aos
 * cinco dias ao mesmo tempo; o `git add .` chega aos cinco dias com dezesseis.
 * As cinco são as mesmas nas três linguagens — o comentário do programa, o
 * ESTRUTURA.md, o MEDICAO.md, o `.gitignore` e o LEIA-ME dos exemplos —,
 * porque o que muda entre elas é o programa, e não o que se esqueceu de
 * guardar.
 *
 * ── O executável fica fora ───────────────────────────────────────────────
 * O `.gitignore` nasce com o nome do executável: o binário se gera de novo
 * do código, ocupa a pasta inteira de vezes, e muda a cada compilação. É o
 * requisito 3.1 visto do lado do repositório — distribui-se o binário, e
 * guarda-se o que o produz.
 */

import { arquivo, pasta, type Commit, type Maquina, type No } from './terminal';
import { programaDaEtapa, type EtapaDoSistema, type LinguagemDoSistema } from './buscaDoSistema';
import { DADOS_DO_SISTEMA } from './projetoDeSistema';
import { BUSCA_EM_PYTHON } from './medicaoDoSistema';
import { ESTRUTURA_DE_REFERENCIA, medicaoDeReferencia } from './referenciasDaCcSi005';

export const RAIZ_DO_SISTEMA = '/home/desbravador/busca';

/** O dia da lição de versionar: o quinto, depois dos quatro da história. */
export const HOJE_DO_SISTEMA = '2026-12-20';
const DIAS = ['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18'] as const;

/**
 * A lição das versões e do README acontece no terminal. As contas de
 * versionar são as da CC-BE006; as do README são as do requisito 7:
 * compilação, uso e limitações.
 */
export const VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA = [
  'vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpa',
  'leiameDoSistemaCompila', 'leiameDoSistemaUso', 'leiameDoSistemaLimitacoes', 'leiameDoSistemaVersionado',
];

export const README_DE_PARTIDA_DO_SISTEMA = '# Busca nas fichas do campori\n';

/* O que o compilador gera e o repositório não guarda. */
const GITIGNORE: Record<LinguagemDoSistema, string> = {
  cpp: 'busca\n',
  go: 'busca\n',
  rust: '/target\n',
};

/* O segundo commit do `.gitignore`, no último dia: o que a medição deixou na pasta. */
const GITIGNORE_DA_MEDICAO: Record<LinguagemDoSistema, [mensagem: string, linhas: string]> = {
  cpp: ['Ignora os relatórios que o DHAT escreve na pasta', 'dhat.out.*\n'],
  go: ['Ignora o executável que o go build gera para o Windows', 'busca.exe\n'],
  rust: ['Ignora os relatórios que o DHAT escreve na pasta', 'dhat.out.*\n'],
};

const VAZAMENTOS: Record<LinguagemDoSistema, string> = {
  cpp: 'Devolve a ficha que era pedida com new e nunca liberada',
  go: 'Fecha o canal do progresso, para a rotina não ficar esperando',
  rust: 'Tira o leak que segurava as fichas até o fim do programa',
};

type Mudancas = Record<string, string | null>;
type Passo = [dia: 0 | 1 | 2 | 3, mensagem: string, mudou: Mudancas];

const programa = (l: LinguagemDoSistema, e: EtapaDoSistema) => programaDaEtapa(l, e);

/** Só o arquivo do programa de uma etapa, sem o go.mod ou o Cargo.toml, que não mudam. */
function codigo(l: LinguagemDoSistema, e: EtapaDoSistema): Mudancas {
  const p = programa(l, e);
  return Object.fromEntries(Object.entries(p).filter(([n]) => !/^(go\.mod|Cargo\.toml)$/.test(n)));
}

function passos(l: LinguagemDoSistema): Passo[] {
  const [msgDaMedicao, linhasDaMedicao] = GITIGNORE_DA_MEDICAO[l];
  return [
    [0, 'Cria a busca nas fichas do campori', programa(l, 'comeco')],
    [0, 'Ignora o executável que o compilador gera', { '.gitignore': GITIGNORE[l] }],
    [0, 'Acrescenta as fichas e os nomes do clube como exemplo', { 'fichas.csv': DADOS_DO_SISTEMA['fichas.csv'], 'nomes.txt': DADOS_DO_SISTEMA['nomes.txt'] }],
    [0, 'Começa o README com o nome do programa', { 'README.md': README_DE_PARTIDA_DO_SISTEMA }],
    [0, 'Recebe o arquivo e o nome pela linha de comando', codigo(l, 'opcoes')],
    [1, 'Procura todos os nomes de um arquivo de consultas', codigo(l, 'leitura')],
    [1, 'Avisa quando o arquivo não abre e pula a linha com defeito', codigo(l, 'erros')],
    [1, 'Guarda um arquivo de fichas com defeito para conferir os avisos', { 'exemplos/ruins.csv': DADOS_DO_SISTEMA['ruins.csv'] }],
    [1, 'Guarda o arquivo pequeno e o grande para comparar as buscas', {
      'exemplos/pequeno.csv': DADOS_DO_SISTEMA['pequeno.csv'], 'exemplos/grande.csv': DADOS_DO_SISTEMA['grande.csv'],
      'exemplos/nomes-grandes.txt': DADOS_DO_SISTEMA['nomes-grandes.txt'],
    }],
    [2, 'Troca a lista pela tabela de dispersão de 1024 baldes', codigo(l, 'estrutura')],
    [2, 'Explica por que a busca usa uma tabela de dispersão', { 'ESTRUTURA.md': ESTRUTURA_DE_REFERENCIA }],
    [2, VAZAMENTOS[l], codigo(l, 'vazamentos')],
    [3, 'Acrescenta a mesma busca em Python, para comparar', { 'busca.py': BUSCA_EM_PYTHON }],
    [3, 'Mede o tempo e a memória contra a versão em Python', { 'MEDICAO.md': medicaoDeReferencia(l) }],
    [3, msgDaMedicao, { '.gitignore': GITIGNORE[l] + linhasDaMedicao }],
  ];
}

type Arquivos = Record<string, string>;

/** Os quinze commits dos quatro dias de trabalho, do mais velho ao mais novo. */
export function commitsDoSistema(l: LinguagemDoSistema): Commit[] {
  const commits: Commit[] = [];
  let arvore: Arquivos = {};
  passos(l).forEach(([dia, mensagem, mudou], i) => {
    arvore = { ...arvore };
    for (const [nome, texto] of Object.entries(mudou)) {
      if (texto === null) delete arvore[`${RAIZ_DO_SISTEMA}/${nome}`];
      else arvore[`${RAIZ_DO_SISTEMA}/${nome}`] = texto;
    }
    commits.push({ id: `s${i + 1}`, mensagem, arvore, pai: i === 0 ? null : `s${i}`, ramo: 'main', data: DIAS[dia] });
  });
  return commits;
}

/* ── As cinco mudanças da noite em que ninguém commitou ────────────────────── */

export interface MudancaPendenteDoSistema {
  arquivo: string;
  /** A mensagem que a solução de referência usa. */
  mensagem: string;
  texto: string;
}

const relativos = (arvore: Arquivos): Arquivos =>
  Object.fromEntries(Object.entries(arvore).map(([c, t]) => [c.slice(RAIZ_DO_SISTEMA.length + 1), t]));

const ARQUIVO: Record<LinguagemDoSistema, string> = { cpp: 'busca.cpp', go: 'main.go', rust: 'src/main.rs' };

/** Cinco, em cinco arquivos, e cada uma é um assunto só. */
export function mudancasPendentesDoSistema(l: LinguagemDoSistema): MudancaPendenteDoSistema[] {
  const commits = commitsDoSistema(l);
  const ultimo = relativos(commits[commits.length - 1].arvore);
  return [
    {
      arquivo: ARQUIVO[l],
      mensagem: 'Diz no começo do programa onde estão as instruções',
      texto: `// A busca nas fichas do campori. Como compilar e usar está no README.md.\n${ultimo[ARQUIVO[l]]}`,
    },
    {
      arquivo: 'ESTRUTURA.md',
      mensagem: 'Conta o que acontece com a tabela quando um balde enche',
      texto: `${ultimo['ESTRUTURA.md']}
Os baldes não crescem: com muito mais fichas do que baldes, cada balde fica com
uma lista comprida, e a busca volta a ficar parecida com a lista de antes.
`,
    },
    {
      arquivo: 'MEDICAO.md',
      mensagem: 'Diz em que computador e com que arquivos a medição foi feita',
      texto: `${ultimo['MEDICAO.md']}
Medido no simulador da plataforma, com as 1500 fichas de fichas.csv e os 300
nomes de nomes.txt. No computador do clube os números mudam; a razão entre os
dois fica parecida.
`,
    },
    {
      arquivo: '.gitignore',
      mensagem: 'Tira do repositório as preferências do editor',
      texto: `${ultimo['.gitignore']}.vscode/\n`,
    },
    {
      arquivo: 'exemplos/LEIA-ME.md',
      mensagem: 'Explica o que há em cada arquivo de exemplo',
      texto: `# Os arquivos de exemplo

- ruins.csv: quatro fichas com defeito, para ver o programa avisar em vez de cair.
- pequeno.csv e grande.csv: mil e quatro mil fichas, para comparar a busca nos dois.
- nomes-grandes.txt: os nomes que se procuram no arquivo grande.
`,
    },
  ];
}

/* ── O disco ───────────────────────────────────────────────────────────────── */

function discoCom(arquivos: Arquivos): No {
  const arvore: Record<string, unknown> = {};
  for (const [caminho, texto] of Object.entries(arquivos)) {
    const partes = caminho.split('/');
    let atual = arvore;
    partes.slice(0, -1).forEach(p => { atual = (atual[p] ??= {}) as Record<string, unknown>; });
    atual[partes[partes.length - 1]] = texto;
  }
  const montar = (o: Record<string, unknown>): No => pasta(Object.fromEntries(Object.entries(o)
    .map(([n, v]) => [n, typeof v === 'string' ? arquivo(v) : montar(v as Record<string, unknown>)])));
  return pasta({ home: pasta({ desbravador: pasta({ busca: montar(arvore) }) }) });
}

/** O computador da lição, na linguagem da pessoa: quinze commits em quatro dias, e cinco mudanças por guardar. */
export function computadorDoSistema(l: LinguagemDoSistema): Maquina {
  const commits = commitsDoSistema(l);
  const disco = {
    ...relativos(commits[commits.length - 1].arvore),
    ...Object.fromEntries(mudancasPendentesDoSistema(l).map(m => [m.arquivo, m.texto])),
  };
  return {
    disco: discoCom(disco),
    cwd: RAIZ_DO_SISTEMA,
    repo: {
      raiz: RAIZ_DO_SISTEMA,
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
    hoje: HOJE_DO_SISTEMA,
  };
}

/* ── O README, que é o requisito 7 ─────────────────────────────────────────── */

const COMPILAR: Record<LinguagemDoSistema, string> = {
  cpp: '1. Instale o g++ 13 ou mais novo.\n2. Na pasta do projeto, rode g++ -Wall -g -O2 -o busca busca.cpp.\n\nO -O2 é o que deixa o executável rápido: sem ele, o g++ gera a versão de depuração.',
  go: '1. Instale o Go 1.24 ou mais novo.\n2. Na pasta do projeto, rode go build. O executável sai com o nome busca.',
  rust: '1. Instale o Rust 1.97 ou mais novo, pelo rustup.\n2. Na pasta do projeto, rode cargo build --release. O executável sai em target/release/busca.',
};

const EXECUTAVEL: Record<LinguagemDoSistema, string> = { cpp: './busca', go: './busca', rust: './target/release/busca' };

/** O README como a solução de referência o escreve, em cada linguagem. */
export function readmeDoSistema(l: LinguagemDoSistema): string {
  const exe = EXECUTAVEL[l];
  return `${README_DE_PARTIDA_DO_SISTEMA}
Procura nomes nas fichas de inscrição do campori, lidas de um arquivo CSV com
id, nome, unidade e idade separados por ponto e vírgula.

## Compilação

${COMPILAR[l]}

## Uso

- \`--arquivo\`: o arquivo CSV das fichas, obrigatório em toda execução.
- \`--nome\`: um nome só a procurar, escrito entre aspas se tiver espaço.
- \`--consultas\`: um arquivo com um nome por linha, para procurar vários de uma vez.

Exemplos:

    ${exe} --arquivo fichas.csv --nome "Ana Souza"
    ${exe} --arquivo fichas.csv --consultas nomes.txt

Sem o arquivo, o programa escreve como se usa e sai com o código 2. Se o arquivo
não abre, ele avisa e sai com o código 1, sem cair.

## Limitações

- A tabela tem 1024 baldes fixos, e com muito mais fichas a busca fica mais lenta.
- O nome tem de ser escrito exatamente igual, com as maiúsculas e os acentos da ficha.
- O arquivo inteiro é lido para a memória antes da primeira busca começar.
`;
}
