import { compilarGo, executarGo, type CompilacaoGo, type PastaGo } from './goSimulado';
import type { ResultadoDaExecucaoGo } from './goExecucao';
import { fontesDoGo, type ExecucaoDoGo } from './terminalDoGo';
import {
  GO_MOD, MODELO_COMPILAR, MODELO_ERROS, ENTRADA_ERROS, MODELO_ROTINAS, MODELO_CANAIS, DADOS_CANAIS,
  DADOS_CANAIS_VARIANTE, MODELO_CORRIDA, MODELO_TEMPO, DADOS_TEMPO, DADOS_TEMPO_VARIANTE, COMPARACAO_INICIAL,
  MODELO_NUCLEOS, EXPLICACAO_INICIAL,
} from './modelosDaCcSi003';

/**
 * As sete lições de fazer da CC-SI003 — Go —, e o que cada uma cobra.
 *
 * É o arranjo da CC-SI001 com o `go` no lugar do gcc: as tarefas compilam e
 * rodam o código de agora por baixo, com entradas que a pessoa não escolheu,
 * e a **variante** troca a entrada ou o `dados.go` para que a saída escrita à
 * mão não passe. O **gesto** — ver o compilador recusar o import que sobra,
 * ver o programa acabar antes das rotinas, ver o deadlock, ver o detector de
 * corrida — vem do que o terminal rodou.
 *
 * Três coisas daqui não têm par nas veredas anteriores:
 *
 * - **a ordem das rotinas não é conferida.** Quatro avisos que chegam juntos
 *   saem em qualquer ordem no Go de verdade, e a tarefa compara o conjunto;
 * - **o tempo é medido, e a variante prova que é.** Os tempos que o programa
 *   escreve saem do relógio do simulador, e a mesma conta com um limite maior
 *   tem de levar mais tempo — o número escrito à mão não cresce;
 * - **o que se escreve sobre o tempo cita o tempo de agora.** O texto da
 *   comparação e o da explicação têm de trazer os números que o programa de
 *   agora mede, e não os do exemplo do comentário.
 */

export type LicaoDaCcSi003 = 'compilar' | 'erros' | 'rotinas' | 'canais' | 'corrida' | 'tempo' | 'nucleos';

/** As lições do laboratório de Go: as sete de cima e o projeto, que mora em `projetoDaCcSi003.ts` porque tem duas modalidades. */
export type LicaoDoGo = LicaoDaCcSi003 | 'projeto';

export interface ContextoDoGo {
  arquivos: PastaGo;
  /** O que o terminal rodou, do mais antigo ao mais novo. */
  execucoes: ExecucaoDoGo[];
}

export interface MetaDoGo {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoGo) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoGo) => string | undefined;
}

export interface DefinicaoDaLicaoGo {
  arquivos: PastaGo;
  editaveis: string[];
  abre: string;
  /** Os comandos que viram botão na barra do terminal. */
  botoes: string[];
  /** O que o programa lê do teclado — a caixa de entrada em cima do terminal. */
  entrada?: string;
  /** Quanto esperar, depois da última tecla, para conferir as tarefas de novo. */
  conferirDepoisDe?: number;
  metas: MetaDoGo[];
}

/* ────────────────────────────────────────────────────────────────────────
   Compilar e rodar por baixo, guardado pelas fontes
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 300) memoria.clear();
  memoria.set(chave, v);
  return v;
}

/** A pasta com o go.mod, para conferir o código mesmo antes do go mod init. */
const comModulo = (a: PastaGo): PastaGo => ('go.mod' in a ? a : { ...a, 'go.mod': GO_MOD });

export function compilacao(arquivos: PastaGo): CompilacaoGo {
  const a = comModulo(arquivos);
  return lembrar(`c|${fontesDoGo(a)}`, () => compilarGo(a));
}

interface OpcoesDeRodar { entrada?: string; corrida?: boolean; ambiente?: Record<string, string> }

/** O programa de agora rodado por baixo. */
export function rodar(arquivos: PastaGo, op: OpcoesDeRodar = {}): ResultadoDaExecucaoGo | null {
  const c = compilacao(arquivos);
  if (!c.ok || !c.programa) return null;
  const a = comModulo(arquivos);
  return lembrar(`r|${JSON.stringify(op)}|${fontesDoGo(a)}`, () =>
    executarGo(c.programa!, { entrada: op.entrada ?? '', corrida: op.corrida, ambiente: op.ambiente, arquivos: a, limitePassos: 8_000_000 }));
}

/** A saída do programa, sem espaço no fim das linhas e sem linha vazia no fim. */
export const linhas = (t: string) => t.replace(/[ \t]+$/gm, '').replace(/\n+$/, '').split('\n');

/** O programa termina normalmente e escreve exatamente estas linhas. */
function escreve(arquivos: PastaGo, esperado: string[], op: OpcoesDeRodar = {}): boolean {
  const r = rodar(arquivos, op);
  return !!r && r.codigo === 0 && !r.limite && linhas(r.saida).join('\n') === esperado.join('\n');
}

/** O que dizer quando o código de agora não passa: a primeira coisa que falta. */
function porQue(arquivos: PastaGo, esperado: string[], op: OpcoesDeRodar = {}): string | undefined {
  const c = compilacao(arquivos);
  if (!c.ok) return 'O programa de agora não compila: rode go build e leia o erro.';
  const r = rodar(arquivos, op);
  if (!r) return undefined;
  const com = op.entrada ? ` com a entrada ${JSON.stringify(op.entrada.trim())}` : '';
  if (r.limite) return 'O programa não termina: há um laço que nunca acaba, ou uma rotina esperando para sempre.';
  if (r.codigo !== 0) return `O programa termina com o código ${r.codigo}${com}, e não 0.`;
  const tem = linhas(r.saida);
  const i = esperado.findIndex((l, k) => tem[k] !== l);
  if (i >= 0) return `A linha ${i + 1}${com} devia ser "${esperado[i]}" e saiu "${tem[i] ?? '(nada)'}".`;
  if (tem.length > esperado.length) return `Sai uma linha a mais${com}: "${tem[esperado.length]}".`;
  return undefined;
}

/** O gesto aconteceu, em qualquer versão do código. */
const fez = (ctx: ContextoDoGo, f: (e: ExecucaoDoGo) => boolean) => ctx.execucoes.some(f);
/** O gesto aconteceu com o código de agora. */
const fezAgora = (ctx: ContextoDoGo, f: (e: ExecucaoDoGo) => boolean) => {
  const agora = fontesDoGo(ctx.arquivos);
  return ctx.execucoes.some(e => e.fontes === agora && f(e));
};
const rodouAlgo = (e: ExecucaoDoGo) => (e.comando === 'run' || e.comando === 'rodar') && e.compilou;

/** O texto do arquivo sem os comentários, para as conferências que leem o código. */
export const semComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');
const codigo = (ctx: { arquivos: PastaGo }, nome = 'main.go') => semComentarios(ctx.arquivos[nome] ?? '');

/** O corpo da func main, para as conferências que olham só para ela. */
function corpoDaMain(texto: string): string {
  const i = texto.search(/\bfunc\s+main\s*\(\s*\)\s*\{/);
  if (i < 0) return '';
  let nivel = 0;
  for (let j = texto.indexOf('{', i); j < texto.length; j++) {
    if (texto[j] === '{') nivel++;
    else if (texto[j] === '}' && --nivel === 0) return texto.slice(i, j + 1);
  }
  return texto.slice(i);
}

/** "327µs", "2.83ms", "1.2s" → nanossegundos. */
export function duracaoEmNs(t: string): number | null {
  const m = t.match(/^(\d+(?:\.\d+)?)(ns|µs|us|ms|s)$/);
  if (!m) return null;
  const f = { ns: 1, µs: 1e3, us: 1e3, ms: 1e6, s: 1e9 }[m[2] as 'ns'];
  return Number(m[1]) * f;
}

const palavrasDe = (t: string) => t.split(/\s+/).filter(p => /\p{L}/u.test(p)).length;

/* ────────────────────────────────────────────────────────────────────────
   1. Compilar num binário só
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_1 = ['Clube Pioneiros', '1. Águia', '2. Falcão', '3. Gavião', '4. Tucano', '4 unidades'];

const licaoCompilar: DefinicaoDaLicaoGo = {
  arquivos: { 'main.go': MODELO_COMPILAR },
  editaveis: ['main.go'],
  abre: 'main.go',
  botoes: ['go mod init clube', 'go build', './clube', 'GOOS=windows go build'],
  metas: [
    {
      id: 'modulo',
      titulo: 'Criar o módulo clube',
      passos: [
        'Aperte "go mod init clube", ou digite o comando no terminal.',
        'O go.mod aparece na lateral: é ele que diz ao Go que esta pasta é um programa, e como ele se chama.',
      ],
      feita: ctx => /^\s*module\s+clube\s*$/m.test(ctx.arquivos['go.mod'] ?? ''),
      motivo: ctx => {
        const m = (ctx.arquivos['go.mod'] ?? '').match(/^\s*module\s+(\S+)/m);
        return m ? `O módulo se chama ${m[1]}: a lição pede clube, que é o nome que o go build dá ao binário.` : undefined;
      },
    },
    {
      id: 'recusou',
      titulo: 'Ver o Go recusar o que sobra',
      passos: [
        'Depois do go mod init, aperte "go build".',
        'Leia as duas linhas: um pacote importado e não usado, e uma variável declarada e não usada. Em Go isso não é aviso, é erro — o programa não compila.',
      ],
      feita: ctx => fez(ctx, e => (e.comando === 'build' || e.comando === 'run') && !e.compilou && /not used/.test(e.saida)),
    },
    {
      id: 'binario',
      titulo: 'Compilar e rodar o binário',
      passos: [
        'Apague a linha do import que sobra e a variável que ninguém usa. Se o import ficar com um pacote só, ele pode virar import "fmt".',
        'Aperte "go build": nada escrito é sucesso, e um arquivo clube aparece na lateral.',
        'Aperte "./clube" e compare com a saída do comentário.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou === e.fontes && e.codigo === 0 && linhas(e.saidaDoPrograma).join('\n') === SAIDA_1.join('\n')),
      motivo: ctx => (fez(ctx, e => e.comando === 'rodar')
        ? 'O ./clube ainda não escreveu a saída do comentário — ou o binário que rodou é de antes da última mudança: rode go build de novo.'
        : undefined),
    },
    {
      id: 'windows',
      titulo: 'Gerar o binário do Windows',
      passos: [
        'Com o programa compilando, aperte "GOOS=windows go build".',
        'Aparece clube.exe ao lado do clube: um arquivo só, com tudo dentro, que roda no computador da secretaria sem o Go instalado lá.',
        'Tente ./clube.exe aqui: o Linux recusa, porque são instruções para outro sistema.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'build' && e.compilou && e.sistema === 'windows'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   2. Erros como valor de volta
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_2 = ['Ana: 12 anos', 'linha 2: idade inválida: "doze"', 'Carla: 15 anos', 'linha 4: idade inválida: ""', 'linha 5: idade fora do intervalo: 130', '3 de 5 linhas com erro'];
const VARIANTE_2 = 'Fábio,abc\nGabi,7\nHeitor,5\nÍris,99\n';
const SAIDA_2V = ['linha 1: idade inválida: "abc"', 'Gabi: 7 anos', 'linha 3: idade fora do intervalo: 5', 'Íris: 99 anos', '2 de 4 linhas com erro'];

function devolveErro(ctx: { arquivos: PastaGo }): boolean {
  const t = codigo(ctx);
  return /\bfunc\s+lerIdade\s*\(\s*\w+\s+string\s*\)\s*\(\s*int\s*,\s*error\s*\)/.test(t)
    && !/,\s*_\s*:?=\s*strconv\.Atoi/.test(t) && compilacao(ctx.arquivos).ok;
}

const licaoErros: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_ERROS },
  editaveis: ['main.go'],
  abre: 'main.go',
  botoes: ['go run .'],
  entrada: ENTRADA_ERROS,
  metas: [
    {
      id: 'zero',
      titulo: 'Ver o erro sumir calado',
      passos: [
        'Aperte "go run ." com a entrada da caixa.',
        'Repare no Bruno e no Davi: "0 anos". O strconv.Atoi avisou que "doze" não é número — e o _ jogou o aviso fora.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && /: 0 anos/.test(e.saidaDoPrograma)),
    },
    {
      id: 'devolve',
      titulo: 'Fazer lerIdade devolver o erro',
      passos: [
        'Escreva func lerIdade(texto string) (int, error), com dois valores de volta.',
        'Dentro, chame strconv.Atoi e guarde os dois valores: n, err := strconv.Atoi(texto). Sem o _.',
        'Se err != nil, devolva 0 e um erro novo: fmt.Errorf("idade inválida: %q", texto).',
        'Se a idade ficar fora de 6 a 99, devolva fmt.Errorf("idade fora do intervalo: %d", n). Senão, devolva n, nil.',
      ],
      feita: devolveErro,
      motivo: ctx => (/\bfunc\s+lerIdade\b/.test(codigo(ctx)) && !compilacao(ctx.arquivos).ok
        ? 'O programa de agora não compila: rode go run . e leia o erro.'
        : /,\s*_\s*:?=\s*strconv\.Atoi/.test(codigo(ctx)) ? 'Ainda há um strconv.Atoi com o erro jogado no _.' : undefined),
    },
    {
      id: 'confere',
      titulo: 'Conferir o erro de cada linha e seguir',
      passos: [
        'No main, conte as linhas e chame idade, err := lerIdade(partes[1]).',
        'Se err != nil, escreva fmt.Printf("linha %d: %v\\n", linha, err), some 1 aos erros e passe para a próxima linha com continue.',
        'Depois do laço, escreva quantas tiveram erro: "3 de 5 linhas com erro".',
        'Troque a entrada da caixa e rode de novo: a conta tem de acompanhar.',
      ],
      feita: ctx => devolveErro(ctx) && escreve(ctx.arquivos, SAIDA_2, { entrada: ENTRADA_ERROS }) && escreve(ctx.arquivos, SAIDA_2V, { entrada: VARIANTE_2 }),
      motivo: ctx => (!devolveErro(ctx) ? 'Primeiro a tarefa de cima: lerIdade devolvendo o erro.'
        : porQue(ctx.arquivos, SAIDA_2, { entrada: ENTRADA_ERROS }) ?? porQue(ctx.arquivos, SAIDA_2V, { entrada: VARIANTE_2 })),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   3. Rotinas leves
   ──────────────────────────────────────────────────────────────────────── */

const AVISOS = ['aviso entregue: Águia', 'aviso entregue: Falcão', 'aviso entregue: Gavião', 'aviso entregue: Tucano'];

function esperaAsRotinas(ctx: { arquivos: PastaGo }): boolean {
  const t = codigo(ctx);
  const main = corpoDaMain(t);
  if (!/\bgo\s+(func\b|\w+\s*\()/.test(t) || /time\.Sleep/.test(main)) return false;
  const r = rodar(ctx.arquivos);
  if (!r || r.codigo !== 0 || r.limite) return false;
  const l = linhas(r.saida);
  return l.length === 5 && l[4] === 'todos avisados em 300ms' && [...l.slice(0, 4)].sort().join('\n') === [...AVISOS].sort().join('\n');
}

const licaoRotinas: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_ROTINAS },
  editaveis: ['main.go'],
  abre: 'main.go',
  botoes: ['go run .'],
  metas: [
    {
      id: 'sumiu',
      titulo: 'Ver a main acabar antes das rotinas',
      passos: [
        'Aperte "go run ." com o programa como está.',
        'Sai só "todos avisados em 0s": as quatro rotinas começaram, mas a main terminou primeiro e levou todas junto.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && /todos avisados/.test(e.saidaDoPrograma) && !/aviso entregue/.test(e.saidaDoPrograma)),
    },
    {
      id: 'espera',
      titulo: 'Esperar as quatro, ao mesmo tempo',
      passos: [
        'Declare var wg sync.WaitGroup na main, e importe "sync".',
        'Antes de cada go, chame wg.Add(1). Dentro da rotina, chame defer wg.Done() — dá para pôr a chamada de avisar numa func anônima: go func() { defer wg.Done(); avisar(u) }().',
        'Antes de escrever o total, chame wg.Wait(): a main para ali até as quatro chamarem Done.',
        'Rode: os quatro avisos, em qualquer ordem, e "todos avisados em 300ms" — e não 1.2s, que seria um depois do outro.',
      ],
      feita: esperaAsRotinas,
      motivo: ctx => {
        const t = codigo(ctx);
        if (/time\.Sleep/.test(corpoDaMain(t))) return 'A main está esperando com time.Sleep: isso é chutar o tempo das rotinas. Espere com um WaitGroup.';
        if (!/\bgo\s+(func\b|\w+\s*\()/.test(t)) return 'Os avisos não estão mais em rotinas: sem o go, eles saem um depois do outro.';
        const r = rodar(ctx.arquivos);
        if (r && r.codigo === 0) {
          const l = linhas(r.saida);
          if (l.length && /todos avisados em/.test(l[l.length - 1]) && l[l.length - 1] !== 'todos avisados em 300ms') {
            return `O total saiu "${l[l.length - 1]}": os avisos têm de andar ao mesmo tempo, e levar 300ms juntos.`;
          }
          if (l.filter(x => x.startsWith('aviso entregue')).length < 4) return 'Nem todos os avisos aparecem: a main ainda não espera as quatro rotinas.';
        }
        return porQue(ctx.arquivos, [...AVISOS, 'todos avisados em 300ms']);
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   4. Canais
   ──────────────────────────────────────────────────────────────────────── */

const PLACAR = ['1. Falcão: 47 pontos', '2. Águia: 45 pontos', '3. Gavião: 43 pontos', '4. Tucano: 41 pontos'];
const PLACAR_V = ['1. Raposa: 32 pontos', '2. Onça: 23 pontos', '3. Coruja: 22 pontos', '4. Lobo: 21 pontos', '5. Tatu: 18 pontos'];

function pelaCanal(ctx: { arquivos: PastaGo }): boolean {
  const t = codigo(ctx);
  return /make\s*\(\s*chan\b/.test(t) && /<-/.test(t) && /\bgo\s+(func\b|\w+\s*\()/.test(t) && !/sync\.Mutex|sync\/atomic/.test(t);
}

const licaoCanais: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_CANAIS, 'dados.go': DADOS_CANAIS },
  editaveis: ['main.go'],
  abre: 'main.go',
  botoes: ['go run .'],
  metas: [
    {
      id: 'impasse',
      titulo: 'Ver o programa travar no canal',
      passos: [
        'Aperte "go run ." com o programa como está.',
        'Leia o "fatal error: all goroutines are asleep - deadlock!": a main espera mais um resultado no for ... range, e não há mais ninguém para mandar.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && /all goroutines are asleep - deadlock!/.test(e.saida)),
    },
    {
      id: 'placar',
      titulo: 'Receber pelo canal e escrever o placar',
      passos: [
        'Troque o for r := range saida por um laço que recebe uma vez por unidade: for range pontos { lista = append(lista, <-saida) }.',
        'Ou feche o canal quando as rotinas acabarem: um WaitGroup, e uma rotina a mais que chama wg.Wait() e depois close(saida).',
        'Os resultados vêm pelo canal: nada de Mutex nem de variável escrita pelas rotinas.',
        'Rode: o placar do comentário. A conferência também troca os dados por outros, com cinco unidades.',
      ],
      feita: ctx => pelaCanal(ctx) && escreve(ctx.arquivos, PLACAR) && escreve({ ...ctx.arquivos, 'dados.go': DADOS_CANAIS_VARIANTE }, PLACAR_V),
      motivo: ctx => (!pelaCanal(ctx) ? 'Os resultados têm de passar pelo canal: make(chan ...), o envio e o recebimento com <-, sem Mutex.'
        : porQue(ctx.arquivos, PLACAR) ?? (porQue({ ...ctx.arquivos, 'dados.go': DADOS_CANAIS_VARIANTE }, PLACAR_V)
          ? 'Com outros dados, de cinco unidades, o placar não sai certo: o programa não pode contar com quatro.' : undefined)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   5. Condição de corrida
   ──────────────────────────────────────────────────────────────────────── */

function semCorrida(ctx: { arquivos: PastaGo }): boolean {
  const t = codigo(ctx);
  if (!/\bgo\s+(func\b|\w+\s*\()/.test(t)) return false;
  const r = rodar(ctx.arquivos, { corrida: true });
  return !!r && r.codigo === 0 && r.corridas === 0 && r.rotinas >= 4 && linhas(r.saida).join('\n') === 'presenças: 40000';
}

const licaoCorrida: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_CORRIDA },
  editaveis: ['main.go'],
  abre: 'main.go',
  botoes: ['go run .', 'go run -race .'],
  conferirDepoisDe: 600,
  metas: [
    {
      id: 'provocou',
      titulo: 'Provocar a corrida e deixar o detector apontar',
      passos: [
        'Aperte "go run -race .": o mesmo programa, com o detector de corrida ligado.',
        'Leia o "WARNING: DATA RACE": uma leitura e uma escrita no total, por rotinas diferentes, sem nada combinando a vez. As duas apontam a linha do total++.',
        'Repare no total. Aqui ele saiu menos de 40000; no computador do clube pode sair certo numa execução e errado na seguinte, porque depende de quem chega primeiro. É por isso que a corrida se procura com o detector, e não olhando o total.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && e.corrida && (e.corridas ?? 0) > 0),
    },
    {
      id: 'consertou',
      titulo: 'Consertar sem tirar as rotinas',
      passos: [
        'Declare var mu sync.Mutex ao lado do total.',
        'Em volta do total++, chame mu.Lock() antes e mu.Unlock() depois: só uma rotina por vez passa por ali.',
        'Outro jeito: um atomic.Int64 do sync/atomic, com total.Add(1) e total.Load() no fim.',
        'As quatro rotinas continuam: tirar o go também acaba com a corrida, e com a concorrência junto.',
      ],
      feita: semCorrida,
      motivo: ctx => {
        if (!/\bgo\s+(func\b|\w+\s*\()/.test(codigo(ctx))) return 'As rotinas sumiram: a lição é consertar a corrida com as quatro rodando juntas.';
        const r = rodar(ctx.arquivos, { corrida: true });
        if (r && r.corridas > 0) return 'O detector ainda acha corrida no programa de agora: alguma leitura ou escrita do total está fora da proteção.';
        return porQue(ctx.arquivos, ['presenças: 40000'], { corrida: true });
      },
    },
    {
      id: 'conferiu',
      titulo: 'Rodar de novo com -race, sem aviso',
      passos: [
        'Com o conserto feito, aperte "go run -race ." de novo.',
        'Nenhum WARNING, e "presenças: 40000". O detector só acusa a corrida que acontece na execução — rodar com ele é parte do conserto.',
      ],
      feita: ctx => semCorrida(ctx) && fezAgora(ctx, e => rodouAlgo(e) && e.corrida && e.corridas === 0 && e.codigo === 0),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   6. Sequencial contra concorrente
   ──────────────────────────────────────────────────────────────────────── */

interface TemposDoPrograma { contagem: number[]; seq: string; con: string; nsSeq: number; nsCon: number }

function temposDe(arquivos: PastaGo, limite: number): TemposDoPrograma | null {
  const r = rodar(arquivos);
  if (!r || r.codigo !== 0 || r.limite) return null;
  const l = linhas(r.saida);
  if (l.length !== 2) return null;
  const re = new RegExp(`^primos até ${limite}: (\\d+) \\((sequencial|concorrente), (\\S+)\\)$`);
  const a = l[0].match(re);
  const b = l[1].match(re);
  if (!a || !b || a[2] !== 'sequencial' || b[2] !== 'concorrente') return null;
  const nsSeq = duracaoEmNs(a[3]);
  const nsCon = duracaoEmNs(b[3]);
  if (nsSeq === null || nsCon === null) return null;
  return { contagem: [Number(a[1]), Number(b[1])], seq: a[3], con: b[3], nsSeq, nsCon };
}

const VARIANTE_6 = (a: PastaGo) => ({ ...a, 'dados.go': DADOS_TEMPO_VARIANTE });

function duasVersoes(ctx: { arquivos: PastaGo }): boolean {
  if (!/\bfunc\s+contarConcorrente\s*\(/.test(codigo(ctx)) || !/\bgo\s+(func\b|\w+\s*\()/.test(codigo(ctx))) return false;
  const t = temposDe(ctx.arquivos, 8000);
  const v = temposDe(VARIANTE_6(ctx.arquivos), 12000);
  return !!t && !!v && t.contagem.every(n => n === 1007) && v.contagem.every(n => n === 1438);
}

function maisRapido(ctx: { arquivos: PastaGo }): boolean {
  if (!duasVersoes(ctx)) return false;
  const t = temposDe(ctx.arquivos, 8000)!;
  const v = temposDe(VARIANTE_6(ctx.arquivos), 12000)!;
  return t.nsCon * 2 < t.nsSeq && v.nsSeq > t.nsSeq && v.nsCon > t.nsCon;
}

const licaoTempo: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_TEMPO, 'dados.go': DADOS_TEMPO, 'comparacao.txt': COMPARACAO_INICIAL },
  editaveis: ['main.go', 'comparacao.txt'],
  abre: 'main.go',
  botoes: ['go run .'],
  conferirDepoisDe: 900,
  metas: [
    {
      id: 'duas',
      titulo: 'Contar os primos das duas maneiras',
      passos: [
        'Escreva func contarConcorrente() int. Divida o intervalo de 2 até limite em quatro pedaços: pedaco := limite / 4, e o pedaço p vai de 2+p*pedaco até 2+(p+1)*pedaco — o último vai até limite+1.',
        'Crie um canal de int, e para cada pedaço uma rotina que manda contar(de, ate) pelo canal.',
        'Receba quatro vezes e some: é o total.',
        'Na main, meça e escreva a segunda linha como a primeira, com "concorrente". As duas contagens têm de dar 1007.',
      ],
      feita: duasVersoes,
      motivo: ctx => {
        if (!/\bfunc\s+contarConcorrente\s*\(/.test(codigo(ctx))) return 'Ainda não existe contarConcorrente.';
        if (!/\bgo\s+(func\b|\w+\s*\()/.test(codigo(ctx))) return 'contarConcorrente não abre nenhuma rotina: sem o go, ela é a sequencial com outro nome.';
        const c = compilacao(ctx.arquivos);
        if (!c.ok) return 'O programa de agora não compila: rode go run . e leia o erro.';
        const t = temposDe(ctx.arquivos, 8000);
        if (!t) return 'A saída tem de ter duas linhas, no formato do comentário: "primos até 8000: N (sequencial, tempo)" e a mesma com "concorrente".';
        if (!t.contagem.every(n => n === 1007)) return `As contagens saíram ${t.contagem.join(' e ')}: as duas têm de dar 1007. Confira as pontas dos pedaços.`;
        return 'Com o limite de 12000, as contagens não dão 1438: o programa tem de usar o limite de dados.go.';
      },
    },
    {
      id: 'rapido',
      titulo: 'A concorrente levar menos da metade do tempo',
      passos: [
        'Rode e compare os dois tempos: com quatro núcleos, a conta dividida em quatro rotinas leva perto de um quarto.',
        'Se ficou parecido, as rotinas não estão andando juntas: talvez a main espere cada uma antes de abrir a próxima.',
      ],
      feita: maisRapido,
      motivo: ctx => {
        if (!duasVersoes(ctx)) return undefined;
        const t = temposDe(ctx.arquivos, 8000)!;
        if (t.nsCon * 2 >= t.nsSeq) return `A concorrente levou ${t.con} e a sequencial ${t.seq}: as rotinas não estão andando ao mesmo tempo.`;
        return 'Os tempos não mudam quando o limite cresce: eles têm de sair do relógio, com time.Since.';
      },
    },
    {
      id: 'comparacao',
      titulo: 'Escrever a comparação com os números medidos',
      passos: [
        'Abra comparacao.txt na lateral.',
        'Escreva os dois tempos exatamente como o programa de agora escreve, um em cada linha.',
        'Embaixo, explique com as suas palavras por que a concorrente levou menos: quantos núcleos trabalharam, e o que cada rotina fazia.',
      ],
      feita: ctx => {
        if (!maisRapido(ctx)) return false;
        const t = temposDe(ctx.arquivos, 8000)!;
        const texto = ctx.arquivos['comparacao.txt'] ?? '';
        const razao = texto.split(/Por que um levou menos que o outro:/)[1] ?? '';
        return texto.includes(t.seq) && texto.includes(t.con) && palavrasDe(razao) >= 12;
      },
      motivo: ctx => {
        if (!maisRapido(ctx)) return 'Primeiro as duas tarefas de cima: a comparação cita os tempos do programa pronto.';
        const t = temposDe(ctx.arquivos, 8000)!;
        const texto = ctx.arquivos['comparacao.txt'] ?? '';
        if (!texto.includes(t.seq) || !texto.includes(t.con)) return `O programa de agora mede ${t.seq} e ${t.con}: o texto tem de trazer esses dois números.`;
        return 'A explicação embaixo de "Por que um levou menos que o outro:" ainda está curta: diga quantos núcleos trabalharam e o que cada rotina fazia.';
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   7. Concorrência não é paralelismo
   ──────────────────────────────────────────────────────────────────────── */

/** O tempo da versão concorrente que uma execução do ./clube escreveu. */
const tempoConcorrente = (e: ExecucaoDoGo) => e.saidaDoPrograma.match(/^concorrente: \d+ primos em (\S+)$/m)?.[1];
const nucleosDe = (e: ExecucaoDoGo) => Number(e.saidaDoPrograma.match(/^núcleos em uso: (\d+)$/m)?.[1] ?? 0);

function ultimaCom(ctx: ContextoDoGo, nucleos: number): ExecucaoDoGo | undefined {
  const agora = fontesDoGo(ctx.arquivos);
  return [...ctx.execucoes].reverse().find(e => rodouAlgo(e) && e.fontes === agora && e.codigo === 0 && nucleosDe(e) === nucleos && tempoConcorrente(e));
}

const secao = (texto: string, titulo: string, proximo?: string) => {
  const depois = texto.split(titulo)[1] ?? '';
  return proximo ? depois.split(proximo)[0] : depois;
};

const licaoNucleos: DefinicaoDaLicaoGo = {
  arquivos: { 'go.mod': GO_MOD, 'main.go': MODELO_NUCLEOS, 'explicacao.txt': EXPLICACAO_INICIAL },
  editaveis: ['explicacao.txt'],
  abre: 'main.go',
  botoes: ['go build', './clube', 'GOMAXPROCS=1 ./clube'],
  metas: [
    {
      id: 'todos',
      titulo: 'Rodar com todos os núcleos',
      passos: [
        'Aperte "go build" e depois "./clube".',
        'A primeira linha diz quantos núcleos o Go usou: 4. Compare os dois tempos.',
      ],
      feita: ctx => !!ultimaCom(ctx, 4),
    },
    {
      id: 'um',
      titulo: 'Rodar com um núcleo só',
      passos: [
        'Aperte "GOMAXPROCS=1 ./clube": a variável na frente do comando vale só para aquela execução.',
        'As quatro rotinas continuam existindo e se revezando — mas só uma anda de cada vez. Veja o que acontece com o tempo da concorrente.',
      ],
      feita: ctx => !!ultimaCom(ctx, 1),
    },
    {
      id: 'explicacao',
      titulo: 'Explicar com um exemplo do dia a dia',
      passos: [
        'Abra explicacao.txt na lateral.',
        'Escreva os dois tempos da versão concorrente que o terminal mostrou, cada um na sua linha.',
        'Diga o que mudou entre os dois: com um núcleo, o programa continua concorrente? Continua paralelo?',
        'Dê um exemplo do dia a dia: uma pessoa que reveza entre duas tarefas, e duas pessoas que fazem cada uma a sua ao mesmo tempo.',
      ],
      feita: ctx => {
        const quatro = ultimaCom(ctx, 4);
        const um = ultimaCom(ctx, 1);
        if (!quatro || !um) return false;
        const t = ctx.arquivos['explicacao.txt'] ?? '';
        const mudou = secao(t, 'O que mudou entre os dois:', 'Um exemplo do dia a dia:');
        const exemplo = secao(t, 'Um exemplo do dia a dia:');
        return t.includes(tempoConcorrente(quatro)!) && t.includes(tempoConcorrente(um)!)
          && palavrasDe(mudou) >= 10 && /paralel/i.test(mudou) && /concorr/i.test(mudou) && palavrasDe(exemplo) >= 15;
      },
      motivo: ctx => {
        const quatro = ultimaCom(ctx, 4);
        const um = ultimaCom(ctx, 1);
        if (!quatro || !um) return 'Primeiro as duas execuções de cima: a explicação cita os tempos que elas mostraram.';
        const t = ctx.arquivos['explicacao.txt'] ?? '';
        if (!t.includes(tempoConcorrente(quatro)!) || !t.includes(tempoConcorrente(um)!)) {
          return `O terminal mostrou ${tempoConcorrente(quatro)} com todos os núcleos e ${tempoConcorrente(um)} com um: o texto tem de trazer esses dois números.`;
        }
        const mudou = secao(t, 'O que mudou entre os dois:', 'Um exemplo do dia a dia:');
        if (palavrasDe(mudou) < 10 || !/paralel/i.test(mudou) || !/concorr/i.test(mudou)) {
          return 'Em "O que mudou entre os dois", diga o que aconteceu com a concorrência e com o paralelismo — as duas palavras.';
        }
        return 'O exemplo do dia a dia ainda está curto.';
      },
    },
  ],
};

export const LICOES_DA_CC_SI003: Record<LicaoDaCcSi003, DefinicaoDaLicaoGo> = {
  compilar: licaoCompilar,
  erros: licaoErros,
  rotinas: licaoRotinas,
  canais: licaoCanais,
  corrida: licaoCorrida,
  tempo: licaoTempo,
  nucleos: licaoNucleos,
};

/** As entradas e as pastas com que as tarefas rodam o programa, para a trava que roda no Go de verdade. */
export const VARIANTES_DA_CC_SI003 = {
  erros: [ENTRADA_ERROS, VARIANTE_2],
  canais: [DADOS_CANAIS, DADOS_CANAIS_VARIANTE],
  tempo: [DADOS_TEMPO, DADOS_TEMPO_VARIANTE],
};
