import { compilarC, executarProgramaC, type CompilacaoC, type ExecucaoC, type PastaC } from './cSimulado';
import { ForaDoSimulador } from './cLexico';
import { fontesDoC, type ExecucaoDoC } from './terminalDoC';
import {
  MODELO_COMPILAR, MODELO_PONTEIROS, MODELO_VETORES, MODELO_MEMORIA, MODELO_SEGFAULT,
  MODELO_ARQUIVOS_MAIN, MODELO_ARQUIVOS_H, MODELO_ARQUIVOS_C, MODELO_VAZAMENTO, MODELO_LISTA, MODELO_EXAMINADOR,
} from './modelosDaCcSi001';

/**
 * As nove lições de fazer da CC-SI001 — C —, e o que cada uma cobra.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Compilar e rodar custa milissegundos no simulador, então as tarefas
 * conferem o código de agora: compilam com o gcc e rodam com entradas que a
 * pessoa não escolheu. A **variante** troca a entrada por outra, com outros
 * nomes e outros números: quem escreveu "Total: 40" no printf acerta a lição
 * e erra a variante. E o **Valgrind** roda por baixo, com outra entrada: é
 * ele que separa o programa que acerta a saída do que acerta a saída
 * vazando ou escrevendo fora do bloco.
 *
 * E há o **gesto**: o que a pessoa fez no terminal. Ver o gcc recusar, ver o
 * executável velho rodar, ver o programa cair e o Valgrind apontar a linha —
 * isso só acontece fazendo. O gesto vem marcado com as fontes de então.
 *
 * Toda tarefa que confere o código cobra também que ele compile **sem
 * aviso**: com `-Wall`, o aviso do gcc é metade dos erros de C, e a lição
 * que fecha com aviso ensina a não ler o terminal.
 */

export type LicaoDaCcSi001 = 'compilar' | 'ponteiros' | 'vetores' | 'memoria' | 'segfault' | 'arquivos' | 'vazamento' | 'lista' | 'examinador';

export interface ContextoDoC {
  arquivos: PastaC;
  /** O que o terminal rodou, do mais antigo ao mais novo. */
  execucoes: ExecucaoDoC[];
}

export interface MetaDoC {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoC) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoC) => string | undefined;
}

export interface DefinicaoDaLicaoC {
  arquivos: PastaC;
  editaveis: string[];
  abre: string;
  /** Os arquivos .c que vão na linha do gcc. */
  compilar: string[];
  /** O que o programa lê do teclado — a caixa de entrada em cima do terminal. */
  entrada?: string;
  /** O teto de passos do terminal, onde o programa da lição demora de propósito. */
  limiteDePassos?: number;
  /**
   * Quanto esperar, depois da última tecla, para conferir as tarefas de novo.
   * Nas lições que rodam o programa com milhares de dados, conferir a cada
   * tecla travaria o editor.
   */
  conferirDepoisDe?: number;
  metas: MetaDoC[];
}

/* ────────────────────────────────────────────────────────────────────────
   Compilar e rodar por baixo, guardado pelas fontes
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 400) memoria.clear();
  memoria.set(chave, v);
  return v;
}

export function compilacao(arquivos: PastaC, compilar: string[]): CompilacaoC {
  return lembrar(`c|${compilar.join(' ')}|${fontesDoC(arquivos)}`, () => {
    try {
      return compilarC(arquivos, compilar.filter(a => a in arquivos));
    } catch (e) {
      if (e instanceof ForaDoSimulador) return { ok: false, texto: `[simulador] ${e.message}\n`, diags: [], avisos: 0 };
      throw e;
    }
  });
}

/** O programa de agora rodado com uma entrada, com ou sem o Valgrind. */
export function rodar(arquivos: PastaC, compilar: string[], entrada: string, valgrind = false): ExecucaoC | null {
  const c = compilacao(arquivos, compilar);
  if (!c.ok || !c.programa) return null;
  return lembrar(`r|${valgrind}|${compilar.join(' ')}|${entrada}|${fontesDoC(arquivos)}`, () =>
    executarProgramaC(c.programa!, { entrada, valgrind, leakCheckFull: valgrind, limiteDePassos: 2_000_000, comando: './clube' }));
}

const limpo = (arquivos: PastaC, compilar: string[]) => {
  const c = compilacao(arquivos, compilar);
  return c.ok && c.avisos === 0;
};

/** A saída do programa, sem espaço no fim das linhas e sem linha vazia no fim. */
const linhas = (t: string) => t.replace(/[ \t]+$/gm, '').replace(/\n+$/, '').split('\n');

/** O programa compila sem aviso, termina normalmente e escreve exatamente estas linhas. */
function escreve(arquivos: PastaC, compilar: string[], entrada: string, esperado: string[]): boolean {
  if (!limpo(arquivos, compilar)) return false;
  const r = rodar(arquivos, compilar, entrada);
  return !!r && r.codigo === 0 && !r.limite && linhas(r.saida).join('\n') === esperado.join('\n');
}

/** O que dizer quando o código de agora não passa: a primeira coisa que falta. */
function porQue(arquivos: PastaC, compilar: string[], entrada: string, esperado: string[]): string | undefined {
  const c = compilacao(arquivos, compilar);
  if (!c.ok) return 'O programa de agora não compila: rode o gcc e leia o erro.';
  if (c.avisos > 0) return `O programa compila com ${c.avisos === 1 ? 'um aviso' : `${c.avisos} avisos`}: com -Wall, aviso é defeito esperando a hora de aparecer.`;
  const r = rodar(arquivos, compilar, entrada);
  if (!r) return undefined;
  if (r.limite) return 'O programa não termina: há um laço que nunca acaba.';
  if (r.sinal) return `O programa cai (${r.sinal}) com a entrada ${JSON.stringify(entrada.trim())}.`;
  if (r.codigo !== 0) return `O programa termina com o código ${r.codigo}, e não 0.`;
  const tem = linhas(r.saida);
  const i = esperado.findIndex((l, k) => tem[k] !== l);
  if (i >= 0) return `Com a entrada ${JSON.stringify(entrada.trim())}, a linha ${i + 1} devia ser "${esperado[i]}" e saiu "${tem[i] ?? '(nada)'}".`;
  if (tem.length > esperado.length) return `Com a entrada ${JSON.stringify(entrada.trim())}, sai uma linha a mais: "${tem[esperado.length]}".`;
  return undefined;
}

/** O Valgrind não acusou nada e todo bloco voltou — e o programa pediu algum. */
function memoriaLimpa(arquivos: PastaC, compilar: string[], entrada: string, minimo = 1): boolean {
  if (!limpo(arquivos, compilar)) return false;
  const r = rodar(arquivos, compilar, entrada, true);
  if (!r || r.codigo !== 0) return false;
  return /ERROR SUMMARY: 0 errors/.test(r.erro) && /All heap blocks were freed/.test(r.erro) && r.blocosPedidos >= minimo;
}

function semErrosDeMemoria(arquivos: PastaC, compilar: string[], entrada: string, minimo = 1): boolean {
  if (!limpo(arquivos, compilar)) return false;
  const r = rodar(arquivos, compilar, entrada, true);
  /* O vazamento também conta no ERROR SUMMARY do --leak-check=full: aqui se
     perguntam só os acessos — ler e escrever fora do bloco, devolver errado. */
  return !!r && r.codigo === 0 && !/Invalid (read|write|free)|Conditional jump|uninitialised/.test(r.erro) && r.blocosPedidos >= minimo;
}

/** O gesto aconteceu, em qualquer versão do código. */
const fez = (ctx: ContextoDoC, f: (e: ExecucaoDoC) => boolean) => ctx.execucoes.some(f);
/** O gesto aconteceu com o código de agora. */
const fezAgora = (ctx: ContextoDoC, f: (e: ExecucaoDoC) => boolean) => {
  const agora = fontesDoC(ctx.arquivos);
  return ctx.execucoes.some(e => e.fontes === agora && f(e));
};

/** O texto do arquivo sem os comentários, para as conferências que leem o código. */
const semComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');

const GCC_UM = 'gcc -Wall -g -o clube clube.c';

/* ────────────────────────────────────────────────────────────────────────
   1. Compilar e rodar
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_1 = ['Clube Pioneiros', '24 desbravadores em 4 unidades', '6 por unidade'];

const licaoCompilar: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_COMPILAR },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  metas: [
    {
      id: 'recusou',
      titulo: 'Ver o gcc recusar o programa',
      passos: [
        `Aperte o botão "${GCC_UM}", ou digite o comando no terminal.`,
        'Leia o que o gcc escreveu: o arquivo, a linha e a coluna vêm antes de cada erro, e a linha de código aparece embaixo, com a marca no lugar.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && !e.compilou),
    },
    {
      id: 'limpo',
      titulo: 'Compilar sem erro e sem aviso',
      passos: [
        'Conserte o primeiro erro da lista: o "expected ‘,’ or ‘;’" aponta a linha DEPOIS da que ficou sem ponto e vírgula.',
        'O segundo erro sugere o nome certo da variável: "did you mean". Confira com a declaração lá em cima.',
        'Compile de novo, até o gcc não escrever nada: em C, nada escrito é sucesso.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && e.compilou && e.avisos === 0),
    },
    {
      id: 'rodou',
      titulo: 'Rodar e conferir a saída',
      passos: [
        'Depois de compilar, aperte "./clube" ou digite ./clube no terminal.',
        'Compare as três linhas com as do comentário no topo do arquivo.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou === e.fontes && linhas(e.saidaDoPrograma).join('\n') === SAIDA_1.join('\n')),
      motivo: ctx => (fez(ctx, e => e.comando === 'rodar') ? 'A saída do ./clube ainda não é a do comentário — ou o programa que rodou não era o de agora.' : undefined),
    },
    {
      id: 'velho',
      titulo: 'Ver o executável velho rodar',
      passos: [
        'Com o programa já compilado, mude alguma coisa no código — o nome do clube no printf, por exemplo.',
        'Rode ./clube SEM compilar de novo: sai o que o executável guardou, e não o que está no editor.',
        'É por isso que se compila depois de toda mudança. Desfaça a mudança, se quiser, e compile.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou !== undefined && e.rodou !== e.fontes),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   2. Ponteiros
   ──────────────────────────────────────────────────────────────────────── */

function trocaPorEndereco(arquivos: PastaC): boolean {
  const t = semComentarios(arquivos['clube.c'] ?? '');
  return /\bvoid\s+trocar\s*\(\s*int\s*\*\s*\w+\s*,\s*int\s*\*\s*\w+\s*\)/.test(t) && /\btrocar\s*\(\s*&\s*\w+\s*,\s*&\s*\w+\s*\)/.test(t);
}

const licaoPonteiros: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_PONTEIROS },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: '12 30\n',
  metas: [
    {
      id: 'troca',
      titulo: 'Fazer trocar trocar de verdade',
      passos: [
        'Mude os parâmetros de trocar para int *a e int *b: ponteiros para int.',
        'Dentro de trocar, use *a e *b para ler e escrever o que está nos endereços.',
        'No main, passe os endereços: trocar(&falcao, &onca).',
        'Compile sem aviso e rode com 12 30: a segunda linha tem de mostrar os números trocados.',
      ],
      feita: ctx => trocaPorEndereco(ctx.arquivos)
        && escreve(ctx.arquivos, ['clube.c'], '12 30\n', ['Falcao: 12  Onca: 30', 'Falcao: 30  Onca: 12'].concat(linhaDoEndereco(ctx.arquivos, '12 30\n')))
        && escreve(ctx.arquivos, ['clube.c'], '5 8\n', ['Falcao: 5  Onca: 8', 'Falcao: 8  Onca: 5'].concat(linhaDoEndereco(ctx.arquivos, '5 8\n'))),
      motivo: ctx => (!trocaPorEndereco(ctx.arquivos)
        ? 'trocar ainda recebe cópias: os parâmetros têm de ser int * e a chamada tem de passar &falcao e &onca.'
        : porQue(ctx.arquivos, ['clube.c'], '5 8\n', ['Falcao: 5  Onca: 8', 'Falcao: 8  Onca: 5'])),
    },
    {
      id: 'endereco',
      titulo: 'Mostrar onde mora a variável falcao',
      passos: [
        'Numa terceira linha, escreva o endereço de falcao: &falcao, com %p no printf.',
        'O %p espera um void *: escreva (void *) &falcao.',
        'Rode: o endereço começa por 0x7ff — é a região da pilha, onde moram as variáveis do main.',
      ],
      feita: ctx => {
        if (!limpo(ctx.arquivos, ['clube.c']) || !/%p/.test(semComentarios(ctx.arquivos['clube.c'] ?? ''))) return false;
        const r = rodar(ctx.arquivos, ['clube.c'], '12 30\n');
        return !!r && r.codigo === 0 && /0x7fff[0-9a-f]{8}/.test(r.saida);
      },
    },
  ],
};

/** A terceira linha do programa, que é o endereço e muda de máquina para máquina. */
function linhaDoEndereco(arquivos: PastaC, entrada: string): string[] {
  const r = rodar(arquivos, ['clube.c'], entrada);
  if (!r) return [];
  const l = linhas(r.saida);
  return l.length > 2 && /0x[0-9a-f]+/.test(l[2]) ? l.slice(2) : [];
}

/* ────────────────────────────────────────────────────────────────────────
   3. Vetores e textos
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_3 = '8 7 10 6 9\nLobo Guara\n';
const VARIANTE_3 = '5 5 5 5 10\nOnca\n';

const licaoVetores: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_VETORES },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: ENTRADA_3,
  metas: [
    {
      id: 'soma',
      titulo: 'Somar as cinco notas',
      passos: [
        'O primeiro elemento de um vetor é o 0: notas[0]. O laço da soma começa em outro lugar.',
        'O último é o 4: notas[4]. Um laço "i < 5" para no lugar certo.',
        'Compile, rode com a entrada da caixa e confira o total: 40.',
      ],
      feita: ctx => saidaDoVetor(ctx.arquivos, ENTRADA_3, ['Total: 40', 'Media: 8.0'], 0) && saidaDoVetor(ctx.arquivos, VARIANTE_3, ['Total: 30', 'Media: 6.0'], 0),
      motivo: ctx => motivoDoVetor(ctx.arquivos, VARIANTE_3, ['Total: 30', 'Media: 6.0'], 0),
    },
    {
      id: 'nome',
      titulo: 'Ler o nome inteiro, com o espaço',
      passos: [
        'Troque o scanf("%s") por fgets(nome, sizeof(nome), stdin): o fgets lê a linha inteira.',
        'O scanf das notas deixa o Enter da primeira linha esperando: leia-o antes com getchar(), senão o fgets pega uma linha vazia.',
        'O fgets guarda o Enter do fim no texto. Tire-o com nome[strcspn(nome, "\\n")] = \'\\0\'.',
        'Rode: "Lobo Guara: 10 letras".',
      ],
      feita: ctx => saidaDoVetor(ctx.arquivos, ENTRADA_3, ['Lobo Guara: 10 letras'], 2) && saidaDoVetor(ctx.arquivos, VARIANTE_3, ['Onca: 4 letras'], 2)
        && saidaDoVetor(ctx.arquivos, '1 2 3 4 5\nTico e Teco\n', ['Tico e Teco: 11 letras'], 2),
      motivo: ctx => motivoDoVetor(ctx.arquivos, ENTRADA_3, ['Lobo Guara: 10 letras'], 2),
    },
  ],
};

function saidaDoVetor(arquivos: PastaC, entrada: string, esperado: string[], de: number): boolean {
  if (!limpo(arquivos, ['clube.c'])) return false;
  const r = rodar(arquivos, ['clube.c'], entrada);
  if (!r || r.codigo !== 0 || r.limite) return false;
  const l = linhas(r.saida);
  return l.length === 3 && esperado.every((x, i) => l[de + i] === x);
}

function motivoDoVetor(arquivos: PastaC, entrada: string, esperado: string[], de: number): string | undefined {
  const c = compilacao(arquivos, ['clube.c']);
  if (!c.ok || c.avisos > 0) return porQue(arquivos, ['clube.c'], entrada, []);
  const r = rodar(arquivos, ['clube.c'], entrada);
  if (!r || r.codigo !== 0) return porQue(arquivos, ['clube.c'], entrada, []);
  const l = linhas(r.saida);
  const i = esperado.findIndex((x, k) => l[de + k] !== x);
  if (i >= 0) return `Com a entrada ${JSON.stringify(entrada.trim())}, a linha ${de + i + 1} devia ser "${esperado[i]}" e saiu "${l[de + i] ?? '(nada)'}".`;
  if (l.length !== 3) return `O programa escreve ${l.length} linhas, e não 3.`;
  return undefined;
}

/* ────────────────────────────────────────────────────────────────────────
   4. Memória dinâmica
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_4 = '8\n10 11 12 12 13 11 14 13\n';
const DOZE = '12\n10 11 12 13 14 15 10 11 12 13 14 15\n';

const licaoMemoria: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_MEMORIA },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: ENTRADA_4,
  metas: [
    {
      id: 'media',
      titulo: 'Calcular a média de qualquer quantidade',
      passos: [
        'Inclua o <stdlib.h>, onde moram o malloc e o free.',
        'Depois de ler n, peça o bloco: int *idades = malloc(n * sizeof(int));',
        'Apague o vetor fixo, o MAXIMO e o teste que recusa mais de 5.',
        'Rode com a entrada da caixa: "Media: 12.0".',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], ENTRADA_4, ['Media: 12.0'])
        && escreve(ctx.arquivos, ['clube.c'], DOZE, ['Media: 12.5'])
        && escreve(ctx.arquivos, ['clube.c'], '3\n10 10 13\n', ['Media: 11.0'])
        && /\bmalloc\s*\(/.test(semComentarios(ctx.arquivos['clube.c'] ?? '')),
      motivo: ctx => (!/\bmalloc\s*\(/.test(semComentarios(ctx.arquivos['clube.c'] ?? ''))
        ? 'O programa ainda não pede memória com malloc.'
        : porQue(ctx.arquivos, ['clube.c'], DOZE, ['Media: 12.5'])),
    },
    {
      id: 'tamanho',
      titulo: 'Pedir o tamanho certo',
      passos: [
        'O malloc conta em bytes, e um int tem 4: malloc(n) dá espaço para um quarto das idades.',
        'Multiplique pelo tamanho do que vai dentro: malloc(n * sizeof(int)).',
        'Rode com valgrind --leak-check=full ./clube: nenhum "Invalid write" pode aparecer.',
      ],
      feita: ctx => semErrosDeMemoria(ctx.arquivos, ['clube.c'], DOZE),
      motivo: ctx => {
        const r = rodar(ctx.arquivos, ['clube.c'], DOZE, true);
        if (r && /Invalid (write|read)/.test(r.erro)) return 'O Valgrind acusa escrita ou leitura fora do bloco: rode-o e veja a linha.';
        return undefined;
      },
    },
    {
      id: 'free',
      titulo: 'Devolver o bloco',
      passos: [
        'No fim, antes do return, devolva o bloco: free(idades);',
        'Rode com o Valgrind: "All heap blocks were freed".',
      ],
      feita: ctx => memoriaLimpa(ctx.arquivos, ['clube.c'], DOZE),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   5. Falha de segmentação
   ──────────────────────────────────────────────────────────────────────── */

const licaoSegfault: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_SEGFAULT },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: 'Zeca\n',
  metas: [
    {
      id: 'caiu',
      titulo: 'Ver o programa cair',
      passos: [
        'Compile e rode com Ana na caixa de entrada: funciona.',
        'Troque para Zeca e rode de novo: "Segmentation fault (core dumped)".',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.sinal === 'SIGSEGV'),
    },
    {
      id: 'onde',
      titulo: 'Achar a linha com o Valgrind',
      passos: [
        'Com Zeca na entrada, rode valgrind ./clube.',
        'O "Invalid read" diz o que o programa tentou ler; a última linha de cada pilha, "main (clube.c:…)", diz onde.',
        'O endereço é "not stack\'d, malloc\'d or (recently) free\'d": quase zero, que é o que se ganha seguindo um NULL.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'valgrind' && /Process terminating with default action of signal 11/.test(e.saida)),
    },
    {
      id: 'trata',
      titulo: 'Tratar quem não está no clube',
      passos: [
        'Antes de usar m->nome, pergunte se m é NULL.',
        'Se for, escreva "Zeca nao esta no clube" — com o nome que foi lido — e termine com return 0.',
        'Rode com Zeca e com Ana.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], 'Zeca\n', ['Zeca nao esta no clube'])
        && escreve(ctx.arquivos, ['clube.c'], 'Bruno\n', ['Bruno nao esta no clube'])
        && escreve(ctx.arquivos, ['clube.c'], 'Ana\n', ['Ana: unidade Falcao'])
        && escreve(ctx.arquivos, ['clube.c'], 'Caio\n', ['Caio: unidade Lobo']),
      motivo: ctx => porQue(ctx.arquivos, ['clube.c'], 'Bruno\n', ['Bruno nao esta no clube']) ?? porQue(ctx.arquivos, ['clube.c'], 'Caio\n', ['Caio: unidade Lobo']),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   6. Vários arquivos
   ──────────────────────────────────────────────────────────────────────── */

const DOIS = ['main.c', 'unidade.c'];
const SAIDA_6 = ['Falcao: 3 membros', 'Falcao: media 12.0 anos'];

function cabecalhoNoLugar(arquivos: PastaC): boolean {
  const h = semComentarios(arquivos['unidade.h'] ?? '');
  const main = semComentarios(arquivos['main.c'] ?? '');
  const unidade = semComentarios(arquivos['unidade.c'] ?? '');
  const define = (t: string, f: string) => new RegExp(`\\b${f}\\s*\\([^)]*\\)\\s*\\{`).test(t);
  const declara = (t: string, f: string) => new RegExp(`\\b${f}\\s*\\([^)]*\\)\\s*;`).test(t);
  return declara(h, 'contar') && declara(h, 'media') && define(unidade, 'contar') && define(unidade, 'media')
    && !define(main, 'contar') && !define(main, 'media') && !/#include\s+"unidade\.c"/.test(main);
}

const licaoArquivos: DefinicaoDaLicaoC = {
  arquivos: { 'main.c': MODELO_ARQUIVOS_MAIN, 'unidade.h': MODELO_ARQUIVOS_H, 'unidade.c': MODELO_ARQUIVOS_C },
  editaveis: ['main.c', 'unidade.h', 'unidade.c'],
  abre: 'main.c',
  compilar: DOIS,
  metas: [
    {
      id: 'ligador',
      titulo: 'Ver o ligador reclamar',
      passos: [
        'Compile só o main.c: gcc -Wall -g -o clube main.c',
        'O main.c compila — o cabeçalho prometeu que contar existe —, mas o ligador não acha quem a escreveu: "undefined reference to `contar\'".',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && /undefined reference to/.test(e.saida)),
    },
    {
      id: 'cabecalho',
      titulo: 'Completar o cabeçalho',
      passos: [
        'Compile os dois: gcc -Wall -g -o clube main.c unidade.c',
        'O aviso "implicit declaration of function ‘media’" diz que o main.c usa media sem ter visto a declaração.',
        'Declare media no unidade.h, ao lado de contar — só a primeira linha da função, terminada em ponto e vírgula.',
        'Compile de novo: nenhum aviso.',
      ],
      feita: ctx => cabecalhoNoLugar(ctx.arquivos) && escreve(ctx.arquivos, DOIS, '', SAIDA_6),
      motivo: ctx => (!cabecalhoNoLugar(ctx.arquivos)
        ? 'As duas funções têm de ser declaradas no unidade.h e escritas no unidade.c — e o main.c não escreve nenhuma delas, nem inclui o .c.'
        : porQue(ctx.arquivos, DOIS, '', SAIDA_6)),
    },
    {
      id: 'rodou',
      titulo: 'Rodar o programa dos dois arquivos',
      passos: ['Depois de compilar os dois sem aviso, rode ./clube e confira as duas linhas.'],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou === e.fontes && linhas(e.saidaDoPrograma).join('\n') === SAIDA_6.join('\n')),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   7. Vazamento
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_7 = '3\nAna\nBia\nCaio\n';
const VARIANTE_7 = '5\nDavi\nEva\nFabi\nGabi\nHeitor\n';

const licaoVazamento: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_VAZAMENTO },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: ENTRADA_7,
  metas: [
    {
      id: 'mostrou',
      titulo: 'Mostrar o vazamento com o Valgrind',
      passos: [
        'Compile e rode com valgrind --leak-check=full ./clube',
        'Leia o "definitely lost": quantos bytes, em quantos blocos, e a linha do malloc que os pediu.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'valgrind' && !!e.completo && /definitely lost in loss record/.test(e.saida)),
      motivo: ctx => (fez(ctx, e => e.comando === 'valgrind' && !e.completo)
        ? 'Sem --leak-check=full o Valgrind só diz quanto vazou; com ele, diz de qual malloc.'
        : undefined),
    },
    {
      id: 'consertou',
      titulo: 'Devolver tudo o que foi pedido',
      passos: [
        'Cada malloc pede um free. Os nomes foram pedidos um por um: devolva-os num laço.',
        'O vetor dos ponteiros também foi pedido com malloc: devolva-o DEPOIS dos nomes — antes, o free leva junto o caminho até eles.',
        'A saída não muda: só a memória volta.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], ENTRADA_7, ['1. Ana', '2. Bia', '3. Caio'])
        && escreve(ctx.arquivos, ['clube.c'], VARIANTE_7, ['1. Davi', '2. Eva', '3. Fabi', '4. Gabi', '5. Heitor'])
        && memoriaLimpa(ctx.arquivos, ['clube.c'], VARIANTE_7, 6),
      motivo: ctx => {
        const r = rodar(ctx.arquivos, ['clube.c'], VARIANTE_7, true);
        if (r && /Invalid read/.test(r.erro)) return 'O Valgrind acusa leitura depois do free: algum bloco foi devolvido antes da hora.';
        if (r && /definitely lost|indirectly lost/.test(r.erro)) return 'Ainda sobra memória sem devolver.';
        return porQue(ctx.arquivos, ['clube.c'], VARIANTE_7, ['1. Davi', '2. Eva', '3. Fabi', '4. Gabi', '5. Heitor']);
      },
    },
    {
      id: 'conferiu',
      titulo: 'Conferir com o Valgrind',
      passos: ['Compile o programa consertado e rode valgrind --leak-check=full ./clube de novo: "All heap blocks were freed -- no leaks are possible".'],
      feita: ctx => fezAgora(ctx, e => e.comando === 'valgrind' && e.rodou === e.fontes && /All heap blocks were freed/.test(e.saida) && /ERROR SUMMARY: 0 errors/.test(e.saida)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   8. Lista encadeada
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_8 = '+ Ana\n+ Bia\n+ Caio\n? Bia\n- Bia\n? Bia\n=\n';

const licaoLista: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_LISTA },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: ENTRADA_8,
  metas: [
    {
      id: 'inserir',
      titulo: 'Inserir no fim',
      passos: [
        'Em inserir, peça um nó com malloc(sizeof(struct no)), copie o nome com strcpy e ponha NULL em prox.',
        'Se a lista está vazia, o nó novo é a lista: devolva-o.',
        'Senão, ande pelos prox até o último nó e pendure o novo nele.',
        'Teste com "+ Ana", "+ Bia" e "=" na entrada.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], '=\n+ Ana\n+ Bia\n+ Caio\n=\n', ['(vazia)', 'Ana -> Bia -> Caio -> (fim)'])
        && escreve(ctx.arquivos, ['clube.c'], '+ Zeca\n=\n+ Yara\n=\n', ['Zeca -> (fim)', 'Zeca -> Yara -> (fim)']),
      motivo: ctx => porQue(ctx.arquivos, ['clube.c'], '=\n+ Ana\n+ Bia\n+ Caio\n=\n', ['(vazia)', 'Ana -> Bia -> Caio -> (fim)']),
    },
    {
      id: 'buscar',
      titulo: 'Buscar pelo nome',
      passos: [
        'Em buscar, ande pela lista com um ponteiro, de nó em nó, até o NULL.',
        'Compare os nomes com strcmp: == compara os endereços, e não as letras.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], '+ Ana\n+ Bia\n? Bia\n? Ana\n? Zeca\n', ['Bia: esta', 'Ana: esta', 'Zeca: nao esta'])
        && escreve(ctx.arquivos, ['clube.c'], '? Ana\n', ['Ana: nao esta']),
      motivo: ctx => porQue(ctx.arquivos, ['clube.c'], '+ Ana\n+ Bia\n? Bia\n? Ana\n? Zeca\n', ['Bia: esta', 'Ana: esta', 'Zeca: nao esta']),
    },
    {
      id: 'remover',
      titulo: 'Remover do começo, do meio e do fim',
      passos: [
        'Em remover, ande guardando o nó anterior.',
        'Achou no começo? A lista passa a começar no prox dele. Achou no meio ou no fim? O anterior passa a apontar para o prox dele.',
        'Devolva o nó tirado com free — depois de religar a lista, e não antes.',
        'Teste tirando o primeiro, um do meio, o último e um que não está.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], '+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n', [
        'B -> C -> D -> (fim)', 'B -> D -> (fim)', 'B -> (fim)', 'Z: nao esta', '(vazia)',
      ]) && escreve(ctx.arquivos, ['clube.c'], ENTRADA_8, ['Bia: esta', 'Bia: nao esta', 'Ana -> Caio -> (fim)']),
      motivo: ctx => porQue(ctx.arquivos, ['clube.c'], '+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n', [
        'B -> C -> D -> (fim)', 'B -> D -> (fim)', 'B -> (fim)', 'Z: nao esta', '(vazia)',
      ]),
    },
    {
      id: 'liberar',
      titulo: 'Devolver todos os nós',
      passos: [
        'Em liberar, ande pela lista devolvendo cada nó.',
        'Guarde o prox ANTES do free: depois dele, o nó não é mais seu, e ler o prox é ler memória devolvida.',
        'Rode com o Valgrind: nenhum erro, e "All heap blocks were freed".',
      ],
      feita: ctx => memoriaLimpa(ctx.arquivos, ['clube.c'], '+ A\n+ B\n+ C\n- B\n+ D\n+ E\n', 4)
        && memoriaLimpa(ctx.arquivos, ['clube.c'], '+ A\n- A\n+ B\n', 2),
      motivo: ctx => {
        const r = rodar(ctx.arquivos, ['clube.c'], '+ A\n+ B\n+ C\n- B\n+ D\n+ E\n', true);
        if (r && /Invalid read/.test(r.erro)) return 'O Valgrind acusa leitura de um nó já devolvido.';
        if (r && /lost/.test(r.erro)) return 'Ainda sobram nós sem devolver no fim.';
        return undefined;
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   9. O problema do examinador
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_9 = 'Ana 12 Falcao\nBia 11 Onca\nCaio 16 Falcao\nDavi 11 Falcao\nEva 9 Lobo\nFabi 14 Lobo\n.\n';
const SAIDA_9 = ['Caio: idade 16 fora da faixa', 'Eva: idade 9 fora da faixa', 'Falcao: 2 inscritos, media 11.5', 'Onca: 1 inscritos, media 11.0', 'Lobo: 1 inscritos, media 14.0'];

/** Um campori grande: 120 inscrições em 24 unidades, para nenhum limite fixo pequeno passar. */
function camporiGrande(): { entrada: string; saida: string[] } {
  const unidades = Array.from({ length: 24 }, (_, i) => `Unidade${String.fromCharCode(65 + i)}`);
  const entrada: string[] = [];
  const conta = new Map<string, { n: number; soma: number }>();
  const recusas: string[] = [];
  for (let i = 0; i < 120; i++) {
    const u = unidades[(i * 7) % 24];
    const idade = 9 + ((i * 5) % 8);
    const nome = `M${i}`;
    entrada.push(`${nome} ${idade} ${u}`);
    if (idade < 10 || idade > 15) { recusas.push(`${nome}: idade ${idade} fora da faixa`); continue; }
    const c = conta.get(u) ?? { n: 0, soma: 0 };
    c.n++;
    c.soma += idade;
    conta.set(u, c);
  }
  const saida = [...recusas, ...[...conta].map(([u, c]) => `${u}: ${c.n} inscritos, media ${(c.soma / c.n).toFixed(1)}`)];
  return { entrada: `${entrada.join('\n')}\n.\n`, saida };
}

/** As recusas saem na hora em que a linha é lida: a ordem delas é a das linhas, e vêm antes do resumo. */
function soRecusas(arquivos: PastaC): boolean {
  const entrada = 'Lia 8 Onca\nMia 13 Onca\nNina 17 Lobo\n.\n';
  if (!limpo(arquivos, ['clube.c'])) return false;
  const r = rodar(arquivos, ['clube.c'], entrada);
  if (!r || r.codigo !== 0) return false;
  const l = linhas(r.saida);
  return l[0] === 'Lia: idade 8 fora da faixa' && l[1] === 'Nina: idade 17 fora da faixa';
}

const licaoExaminador: DefinicaoDaLicaoC = {
  arquivos: { 'clube.c': MODELO_EXAMINADOR },
  editaveis: ['clube.c'],
  abre: 'clube.c',
  compilar: ['clube.c'],
  entrada: ENTRADA_9,
  metas: [
    {
      id: 'recusa',
      titulo: 'Recusar quem está fora da faixa',
      passos: [
        'Leia uma inscrição por vez: scanf("%29s", nome), e pare quando o nome for "." (strcmp).',
        'Leia a idade e a unidade, e recuse quem tem menos de 10 ou mais de 15, na hora.',
      ],
      feita: ctx => soRecusas(ctx.arquivos),
      motivo: ctx => (limpo(ctx.arquivos, ['clube.c']) ? 'As recusas não saem como o enunciado pede: "Lia: idade 8 fora da faixa", uma por linha, na hora.' : porQue(ctx.arquivos, ['clube.c'], ENTRADA_9, [])),
    },
    {
      id: 'unidades',
      titulo: 'Resumir por unidade, na ordem em que apareceram',
      passos: [
        'Guarde, para cada unidade, o nome, quantos inscritos e a soma das idades — uma struct.',
        'Procure a unidade entre as que já existem; se não achar, ponha uma nova no fim.',
        'No fim, escreva uma linha por unidade, com a média com uma casa: %.1f.',
      ],
      feita: ctx => escreve(ctx.arquivos, ['clube.c'], ENTRADA_9, SAIDA_9),
      motivo: ctx => porQue(ctx.arquivos, ['clube.c'], ENTRADA_9, SAIDA_9),
    },
    {
      id: 'sem-limite',
      titulo: 'Valer para um campori de qualquer tamanho',
      passos: [
        'O examinador confere com 120 inscrições em 24 unidades: um vetor fixo pequeno não cabe.',
        'Faça o vetor das unidades crescer com realloc quando aparecer uma unidade nova.',
      ],
      feita: ctx => {
        const g = camporiGrande();
        return escreve(ctx.arquivos, ['clube.c'], g.entrada, g.saida) && /\b(malloc|realloc|calloc)\s*\(/.test(semComentarios(ctx.arquivos['clube.c'] ?? ''));
      },
      motivo: ctx => {
        if (!/\b(malloc|realloc|calloc)\s*\(/.test(semComentarios(ctx.arquivos['clube.c'] ?? ''))) return 'O programa não pede memória: ele tem algum limite fixo.';
        const g = camporiGrande();
        return porQue(ctx.arquivos, ['clube.c'], g.entrada, g.saida);
      },
    },
    {
      id: 'memoria',
      titulo: 'Devolver toda a memória',
      passos: ['Devolva com free tudo o que pediu, e rode com o Valgrind: nenhum erro, e "All heap blocks were freed".'],
      feita: ctx => memoriaLimpa(ctx.arquivos, ['clube.c'], camporiGrande().entrada),
      motivo: ctx => {
        const r = rodar(ctx.arquivos, ['clube.c'], camporiGrande().entrada, true);
        if (r && /Invalid/.test(r.erro)) return 'O Valgrind acusa acesso fora de um bloco: rode-o com a entrada grande e veja a linha.';
        if (r && /lost/.test(r.erro)) return 'Ainda sobra memória sem devolver no fim.';
        return undefined;
      },
    },
  ],
};

export const LICOES_DA_CC_SI001: Record<LicaoDaCcSi001, DefinicaoDaLicaoC> = {
  compilar: licaoCompilar,
  ponteiros: licaoPonteiros,
  vetores: licaoVetores,
  memoria: licaoMemoria,
  segfault: licaoSegfault,
  arquivos: licaoArquivos,
  vazamento: licaoVazamento,
  lista: licaoLista,
  examinador: licaoExaminador,
};

export const ENTRADAS_DA_CC_SI001 = { camporiGrande };
