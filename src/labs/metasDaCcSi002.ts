import { compilarCpp, executarProgramaCpp, type CompilacaoCpp, type ExecucaoCpp, type PastaCpp } from './cppSimulado';
import { ForaDoSimulador } from './cLexico';
import { fontesDoC, type ExecucaoDoC } from './terminalDoC';
import type { ContextoDoC, DefinicaoDaLicaoC } from './metasDaCcSi001';
import {
  MODELO_COMPILAR, MODELO_CLASSE, MODELO_CONTEINERES, MODELO_MODELOS,
  MODELO_INTELIGENTES, MODELO_SOBRECARGA, MODELO_TEMPO, MODELO_DESEMPENHO,
} from './modelosDaCcSi002';

/**
 * As oito lições de fazer da CC-SI002 — C++ —, e o que cada uma cobra.
 *
 * É o arranjo da CC-SI001, com o g++ no lugar do gcc: as tarefas compilam e
 * rodam o código de agora com entradas que a pessoa não escolheu, a
 * **variante** troca a entrada para que a saída escrita à mão não passe, e o
 * Valgrind roda por baixo onde a lição é de memória. O **gesto** — ver o g++
 * recusar, ver o Valgrind acusar o vazamento — vem do que o terminal rodou.
 *
 * O que é do C++ é o que se confere no código, e só onde a saída não
 * responde: a troca por referência e não por ponteiro, a classe e não a
 * struct, o contêiner e não o vetor de tamanho chutado, o modelo e não as
 * três cópias, o unique_ptr e não o new. A saída certa com o jeito do C
 * passaria em todas, e a vereda é sobre o jeito do C++.
 *
 * E há uma conferência que não lê texto nenhum: a lição de classes cola uma
 * função no fim do arquivo que tenta mexer no campo por fora, e cobra que o
 * g++ recuse. Privado é o que o compilador protege, e quem decide isso é
 * ele.
 */

export type LicaoDaCcSi002 = 'compilar' | 'classe' | 'conteineres' | 'modelos' | 'inteligentes' | 'sobrecarga' | 'tempo' | 'desempenho';

const MAIN = ['main.cpp'];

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

export function compilacao(arquivos: PastaCpp): CompilacaoCpp {
  return lembrar(`c|${fontesDoC(arquivos)}`, () => {
    try {
      return compilarCpp(arquivos, MAIN.filter(a => a in arquivos));
    } catch (e) {
      if (e instanceof ForaDoSimulador) return { ok: false, texto: `[simulador] ${e.message}\n`, diags: [], avisos: 0 };
      throw e;
    }
  });
}

/** O programa de agora rodado com uma entrada, com ou sem o Valgrind. */
export function rodar(arquivos: PastaCpp, entrada: string, valgrind = false, limite = 2_000_000): ExecucaoCpp | null {
  const c = compilacao(arquivos);
  if (!c.ok || !c.programa) return null;
  return lembrar(`r|${valgrind}|${limite}|${entrada}|${fontesDoC(arquivos)}`, () =>
    executarProgramaCpp(c.programa!, { entrada, valgrind, leakCheckFull: valgrind, limiteDePassos: limite, comando: './clube' }));
}

const limpo = (arquivos: PastaCpp) => {
  const c = compilacao(arquivos);
  return c.ok && c.avisos === 0;
};

/** A saída do programa, sem espaço no fim das linhas e sem linha vazia no fim. */
const linhas = (t: string) => t.replace(/[ \t]+$/gm, '').replace(/\n+$/, '').split('\n');

/** O programa compila sem aviso, termina com o código esperado e escreve exatamente estas linhas. */
function escreve(arquivos: PastaCpp, entrada: string, esperado: string[], codigo = 0): boolean {
  if (!limpo(arquivos)) return false;
  const r = rodar(arquivos, entrada);
  return !!r && r.codigo === codigo && !r.limite && linhas(r.saida).join('\n') === esperado.join('\n');
}

const mostrarEntrada = (e: string) => JSON.stringify(e.trim());

/** O que dizer quando o código de agora não passa: a primeira coisa que falta. */
function porQue(arquivos: PastaCpp, entrada: string, esperado: string[], codigo = 0): string | undefined {
  const c = compilacao(arquivos);
  if (!c.ok) return 'O programa de agora não compila: rode o g++ e leia o erro.';
  if (c.avisos > 0) return `O programa compila com ${c.avisos === 1 ? 'um aviso' : `${c.avisos} avisos`}: com -Wall, aviso é defeito esperando a hora de aparecer.`;
  const r = rodar(arquivos, entrada);
  if (!r) return undefined;
  if (r.limite) return 'O programa não termina: há um laço que nunca acaba, ou que demora demais.';
  if (r.sinal) return `O programa cai (${r.sinal}) com a entrada ${mostrarEntrada(entrada)}.`;
  if (r.codigo !== codigo) return `Com a entrada ${mostrarEntrada(entrada)}, o programa termina com o código ${r.codigo}, e não ${codigo}.`;
  const tem = linhas(r.saida);
  const i = esperado.findIndex((l, k) => tem[k] !== l);
  if (i >= 0) return `Com a entrada ${mostrarEntrada(entrada)}, a linha ${i + 1} devia ser "${esperado[i]}" e saiu "${tem[i] ?? '(nada)'}".`;
  if (tem.length > esperado.length) return `Com a entrada ${mostrarEntrada(entrada)}, sai uma linha a mais: "${tem[esperado.length]}".`;
  return undefined;
}

/** O gesto aconteceu, em qualquer versão do código. */
const fez = (ctx: ContextoDoC, f: (e: ExecucaoDoC) => boolean) => ctx.execucoes.some(f);

/** O texto sem comentários e sem o miolo das aspas, para as conferências que leem o código. */
const codigo = (arquivos: PastaCpp) => (arquivos['main.cpp'] ?? '')
  .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ')
  .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
  .replace(/'(?:[^'\\\n]|\\.)*'/g, "''");

/** Os números escritos num texto. */
const numerosDe = (t: string): string[] => t.match(/\d+/g) ?? [];

/** Quantas palavras um texto tem. */
const palavras = (t: string) => t.split(/\s+/).filter(p => /\p{L}/u.test(p)).length;

const GPP = 'g++ -Wall -g -o clube main.cpp';

/* ────────────────────────────────────────────────────────────────────────
   1. Do C ao C++
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_1 = '12 30\nLobo Guara\n';
const VARIANTE_1 = '5 8\nTico e Teco\n';
const saida1 = (a: number, b: number, nome: string) => [
  `Falcao: ${a}  Onca: ${b}`, `Falcao: ${b}  Onca: ${a}`, `${nome}: ${nome.length} letras`,
];

const trocaPorReferencia = (arquivos: PastaCpp) =>
  /\bvoid\s+trocar\s*\(\s*int\s*&\s*\w+\s*,\s*int\s*&\s*\w+\s*\)/.test(codigo(arquivos));

/** As duas primeiras linhas, que são da troca, nas duas entradas. */
function trocou(arquivos: PastaCpp): boolean {
  if (!limpo(arquivos)) return false;
  return [[ENTRADA_1, 12, 30], [VARIANTE_1, 5, 8]].every(([e, a, b]) => {
    const r = rodar(arquivos, e as string);
    const l = r ? linhas(r.saida) : [];
    return !!r && r.codigo === 0 && l[0] === `Falcao: ${a}  Onca: ${b}` && l[1] === `Falcao: ${b}  Onca: ${a}`;
  });
}

const licaoCompilar: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_COMPILAR },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_1,
  metas: [
    {
      id: 'recusou',
      titulo: 'Ver o g++ recusar o programa',
      passos: [
        `Aperte o botão "${GPP}", ou digite o comando no terminal.`,
        'Leia o primeiro erro: "‘cout’ was not declared in this scope; did you mean ‘std::cout’?".',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && !e.compilou),
    },
    {
      id: 'limpo',
      titulo: 'Compilar sem erro e sem aviso',
      passos: [
        'O cout e o endl moram dentro de std: escreva std::cout e std::endl, como nas outras linhas.',
        'Compile de novo, até o g++ não escrever nada.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && e.compilou && e.avisos === 0),
    },
    {
      id: 'troca',
      titulo: 'Trocar por referência',
      passos: [
        'Rode com a entrada da caixa: a segunda linha repete a primeira, porque trocar recebe cópias.',
        'No C, a saída seria passar ponteiros. No C++, mude os parâmetros para referências: void trocar(int& a, int& b).',
        'O corpo e a chamada ficam como estão: a e b passam a ser outros nomes para falcao e onca.',
        'Compile e rode: "Falcao: 30  Onca: 12".',
      ],
      feita: ctx => trocaPorReferencia(ctx.arquivos) && trocou(ctx.arquivos),
      motivo: ctx => (!trocaPorReferencia(ctx.arquivos)
        ? 'trocar ainda não recebe referências: os parâmetros têm de ser int& a e int& b.'
        : porQue(ctx.arquivos, VARIANTE_1, saida1(5, 8, 'Tico e Teco').slice(0, 2))),
    },
    {
      id: 'nome',
      titulo: 'Ler o nome inteiro num std::string',
      passos: [
        'O cin >> nome lê até o primeiro espaço: "Lobo Guara" vira "Lobo".',
        'Use std::getline, que lê a linha inteira para dentro do std::string.',
        'Antes dele, o Enter que o cin >> deixou na primeira linha precisa sair: std::getline(std::cin >> std::ws, nome).',
        'Rode: "Lobo Guara: 10 letras". O nome.size() conta as letras, sem o \\0 do C.',
      ],
      feita: ctx => escreve(ctx.arquivos, ENTRADA_1, saida1(12, 30, 'Lobo Guara'))
        && escreve(ctx.arquivos, VARIANTE_1, saida1(5, 8, 'Tico e Teco')),
      motivo: ctx => porQue(ctx.arquivos, VARIANTE_1, saida1(5, 8, 'Tico e Teco')),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   2. Classes
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_2 = 'Falcao 6\nOnca 5\n';
const VARIANTE_2 = 'Lobo 9\nTucano 4\n';
const saida2 = (a: string, ma: number, b: string, mb: number) => [
  `Unidade ${a} criada`, `Unidade ${b} criada`,
  `${a}: ${ma} membros`, `${b}: ${mb} membros`, `${a}: ${ma + 1} membros`,
  `Unidade ${b} desfeita`, `Unidade ${a} desfeita`,
];
const ESPERADO_2 = saida2('Falcao', 6, 'Onca', 5);
const ESPERADO_2V = saida2('Lobo', 9, 'Tucano', 4);

/** A saída de agora, linha a linha, nas duas entradas, até a linha `ate`. */
function saidaDaClasse(arquivos: PastaCpp, ate: number): boolean {
  if (!limpo(arquivos)) return false;
  return [[ENTRADA_2, ESPERADO_2], [VARIANTE_2, ESPERADO_2V]].every(([e, esp]) => {
    const r = rodar(arquivos, e as string);
    return !!r && r.codigo === 0 && linhas(r.saida).slice(0, ate).join('\n') === (esp as string[]).slice(0, ate).join('\n');
  });
}

/** O que fica no fim do arquivo para tentar mexer nos campos por fora. */
export const ESPIA = '\nvoid espia(Unidade& u) {\n    u.nome = "";\n    u.membros = 0;\n}\n';

/** O g++ recusa mexer em nome e em membros de fora da classe. */
function camposPrivados(arquivos: PastaCpp): boolean {
  if (!limpo(arquivos)) return false;
  const c = compilacao({ ...arquivos, 'main.cpp': (arquivos['main.cpp'] ?? '') + ESPIA });
  return !c.ok && (c.texto.match(/is private within this context/g) ?? []).length >= 2;
}

const ehClasse = (arquivos: PastaCpp) => /\bclass\s+Unidade\b/.test(codigo(arquivos));

const licaoClasse: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_CLASSE },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_2,
  metas: [
    {
      id: 'construtor',
      titulo: 'Criar as unidades pelo construtor',
      passos: [
        'Troque struct Unidade por class Unidade: numa class, tudo começa privado.',
        'Depois dos campos, escreva public: e um construtor, Unidade(std::string n, int m) : nome(n), membros(m), que escreve "Unidade <nome> criada".',
        'No main, crie com Unidade a(n1, m1); e Unidade b(n2, m2); — sem atribuir campo nenhum depois.',
        'Compile e rode: as duas primeiras linhas dizem que as unidades foram criadas.',
      ],
      feita: ctx => ehClasse(ctx.arquivos) && saidaDaClasse(ctx.arquivos, 2),
      motivo: ctx => (!ehClasse(ctx.arquivos) ? 'Unidade ainda não é uma class.' : porQue(ctx.arquivos, VARIANTE_2, ESPERADO_2V.slice(0, 2))),
    },
    {
      id: 'metodos',
      titulo: 'Mostrar e entrar como métodos',
      passos: [
        'Leve a função mostrar para dentro da classe: void mostrar() const { ... } — o const promete que mostrar não muda nada.',
        'Escreva void entrar(), que soma um membro.',
        'No main: a.mostrar(); b.mostrar(); a.entrar(); a.mostrar(); — e apague a linha que punha -3 no Onça.',
        'Rode: as linhas 3, 4 e 5 mostram 6, 5 e 7 membros.',
      ],
      feita: ctx => ehClasse(ctx.arquivos) && saidaDaClasse(ctx.arquivos, 5) && /\bvoid\s+mostrar\s*\(\s*\)\s*const\b/.test(codigo(ctx.arquivos)),
      motivo: ctx => (!/\bvoid\s+mostrar\s*\(\s*\)\s*const\b/.test(codigo(ctx.arquivos))
        ? 'mostrar ainda não é um método const da classe.'
        : porQue(ctx.arquivos, VARIANTE_2, ESPERADO_2V.slice(0, 5))),
    },
    {
      id: 'privado',
      titulo: 'Deixar o g++ proteger os campos',
      passos: [
        'Os campos nome e membros ficam antes do public:, onde só a própria classe mexe neles. Mantenha esses nomes.',
        'Para conferir, a tarefa cola no fim do arquivo uma função que tenta mudar u.nome e u.membros de fora: o g++ tem de recusar com "is private within this context".',
        'Se você quiser ver o erro, escreva a.membros = 0; no main e compile — depois apague a linha.',
      ],
      feita: ctx => ehClasse(ctx.arquivos) && camposPrivados(ctx.arquivos),
      motivo: ctx => (!limpo(ctx.arquivos) ? porQue(ctx.arquivos, ENTRADA_2, []) : !camposPrivados(ctx.arquivos)
        ? 'Uma função de fora da classe ainda consegue mudar nome ou membros: os dois têm de ficar privados, com esses nomes.'
        : undefined),
    },
    {
      id: 'destrutor',
      titulo: 'Desfazer as unidades pelo destrutor',
      passos: [
        'Escreva o destrutor, ~Unidade(), que escreve "Unidade <nome> desfeita".',
        'Ninguém o chama: ele roda sozinho quando o objeto sai de cena, no fim do main.',
        'Rode e repare na ordem: quem foi criado por último é desfeito primeiro.',
      ],
      feita: ctx => /~\s*Unidade\s*\(\s*\)/.test(codigo(ctx.arquivos)) && saidaDaClasse(ctx.arquivos, 7)
        && escreve(ctx.arquivos, ENTRADA_2, ESPERADO_2) && escreve(ctx.arquivos, VARIANTE_2, ESPERADO_2V),
      motivo: ctx => porQue(ctx.arquivos, VARIANTE_2, ESPERADO_2V),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   3. Contêineres
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_3 = 'Ana Falcao\nBia Onca\nCaio Falcao\nDavi Lobo\nEva Onca\nFabi Falcao\n';
const VARIANTE_3 = 'Lia Tucano\nMia Arara\nNina Tucano\nOto Arara\nPaulo Tucano\nQuin Gaviao\nRui Arara\nSol Tucano\n';

/** O que o programa tem de escrever para uma lista de inscritos. */
export function saida3(entrada: string): string[] {
  const pares = entrada.trim().split('\n').map(l => l.split(' '));
  const porUnidade = new Map<string, number>();
  for (const [, u] of pares) porUnidade.set(u, (porUnidade.get(u) ?? 0) + 1);
  const unidades = [...porUnidade.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return [`${pares.length} inscritos`, ...unidades.map(u => `${u}: ${porUnidade.get(u)}`)];
}

/** Um vetor do C com tamanho escrito: `std::string nomes[100];`. */
const vetorFixo = (arquivos: PastaCpp) => /\b[\w:]+\s+\w+\s*\[\s*\d+\s*\]\s*[;={]/.test(codigo(arquivos));
const usaVector = (arquivos: PastaCpp) => /\b(std::)?vector\s*</.test(codigo(arquivos));
const usaMap = (arquivos: PastaCpp) => /\b(std::)?map\s*</.test(codigo(arquivos));

const licaoConteineres: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_CONTEINERES },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_3,
  metas: [
    {
      id: 'vetor',
      titulo: 'Guardar os nomes num std::vector',
      passos: [
        'Inclua o <vector> e troque std::string nomes[100] por std::vector<std::string> nomes;.',
        'Dentro do laço, nomes.push_back(nome) põe o nome no fim e faz o vetor crescer.',
        'Apague o contador total: nomes.size() sabe quantos são.',
        'Rode: a primeira linha continua "6 inscritos".',
      ],
      feita: ctx => usaVector(ctx.arquivos) && !vetorFixo(ctx.arquivos) && /\.size\s*\(\s*\)/.test(codigo(ctx.arquivos))
        && [ENTRADA_3, VARIANTE_3].every(e => { const r = limpo(ctx.arquivos) ? rodar(ctx.arquivos, e) : null; return !!r && r.codigo === 0 && linhas(r.saida)[0] === saida3(e)[0]; }),
      motivo: ctx => (vetorFixo(ctx.arquivos) ? 'Ainda há um vetor de tamanho fixo no código.'
        : !usaVector(ctx.arquivos) ? 'Os nomes ainda não moram num std::vector.'
          : !/\.size\s*\(\s*\)/.test(codigo(ctx.arquivos)) ? 'Quem conta os inscritos é o nomes.size().'
            : porQue(ctx.arquivos, VARIANTE_3, saida3(VARIANTE_3).slice(0, 1))),
    },
    {
      id: 'mapa',
      titulo: 'Contar as unidades num std::map',
      passos: [
        'Inclua o <map> e crie std::map<std::string, int> porUnidade;.',
        'Dentro do laço, porUnidade[unidade]++: a unidade que ainda não estava entra com 0 e vira 1.',
        'Escreva cada unidade com um for: for (const auto& [u, quantos] : porUnidade).',
        'O map guarda as chaves em ordem: Falcao, Lobo, Onca. Apague os contadores escritos à mão.',
      ],
      feita: ctx => usaMap(ctx.arquivos) && escreve(ctx.arquivos, ENTRADA_3, saida3(ENTRADA_3)) && escreve(ctx.arquivos, VARIANTE_3, saida3(VARIANTE_3)),
      motivo: ctx => (!usaMap(ctx.arquivos) ? 'As unidades ainda não são contadas num std::map.' : porQue(ctx.arquivos, VARIANTE_3, saida3(VARIANTE_3))),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   4. Modelos
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_4 = '3 12 16 11\n3 8.5 9.5 7\n3 Ana Fabi Bia\n';
const VARIANTE_4 = '4 9 10 17 13\n2 6.25 6.5\n4 Zeca Bruno Yara Ana\n';
const ESPERADO_4 = ['Maior idade: 16', 'Maior nota: 9.5', 'Ultimo nome: Fabi'];
const ESPERADO_4V = ['Maior idade: 17', 'Maior nota: 6.5', 'Ultimo nome: Zeca'];

const temModelo = (arquivos: PastaCpp) => /\btemplate\s*<\s*(typename|class)\s+(\w+)\s*>\s*\2\s+maior\s*\(/.test(codigo(arquivos));
const temCopias = (arquivos: PastaCpp) => /\b(maiorIdade|maiorNota|ultimoNome)\s*\(/.test(codigo(arquivos));

const licaoModelos: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_MODELOS },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_4,
  metas: [
    {
      id: 'modelo',
      titulo: 'Uma função modelo no lugar das três cópias',
      passos: [
        'Escreva, antes do main: template <typename T> T maior(const std::vector<T>& v).',
        'O corpo é o de qualquer uma das três, com T no lugar de int, double ou std::string.',
        'No main, chame maior(idades), maior(notas) e maior(nomes): o g++ descobre o T pelo argumento.',
        'Apague maiorIdade, maiorNota e ultimoNome. Rode: a saída é a mesma.',
      ],
      feita: ctx => temModelo(ctx.arquivos) && !temCopias(ctx.arquivos)
        && escreve(ctx.arquivos, ENTRADA_4, ESPERADO_4) && escreve(ctx.arquivos, VARIANTE_4, ESPERADO_4V),
      motivo: ctx => (!temModelo(ctx.arquivos) ? 'Ainda não há uma função modelo maior com o T no retorno: template <typename T> T maior(...).'
        : temCopias(ctx.arquivos) ? 'As três cópias ainda estão no código.'
          : porQue(ctx.arquivos, VARIANTE_4, ESPERADO_4V)),
    },
    {
      id: 'recusa',
      titulo: 'Ver o g++ recusar o modelo com um tipo sem <',
      passos: [
        'O modelo só serve a tipos que sabem dizer qual é menor. Para ver isso, crie no main um std::vector de uma struct sua, sem operator<, e chame maior com ele.',
        'Compile: o erro começa por "In instantiation of", diz com qual T o g++ estava montando a função e aponta o m < x.',
        'Apague a linha e compile de novo.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'gcc' && !e.compilou && /In instantiation of/.test(e.saida)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   5. Ponteiros inteligentes
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_5 = '3\nAna 12\nBia 11\nCaio 16\n';
const ERRADA_5 = '4\nAna 12\nBia 11\nCaio 21\nDavi 10\n';
const VARIANTE_5 = '5\nDavi 10\nEva 9\nFabi 14\nGabi 13\nHeitor 15\n';
const ESPERADO_5 = ['Ana (12 anos)', 'Bia (11 anos)', 'Caio (16 anos)', '3 fichas'];
const ESPERADO_5V = ['Davi (10 anos)', 'Eva (9 anos)', 'Fabi (14 anos)', 'Gabi (13 anos)', 'Heitor (15 anos)', '5 fichas'];

const semNewNemDelete = (arquivos: PastaCpp) => !/\b(new|delete)\b/.test(codigo(arquivos));
const usaUniquePtr = (arquivos: PastaCpp) => /\bunique_ptr\s*</.test(codigo(arquivos));

/** O Valgrind não acusou nada e todo bloco voltou, terminando com o código esperado. */
function memoriaLimpa(arquivos: PastaCpp, entrada: string, codigoEsperado: number): boolean {
  if (!limpo(arquivos)) return false;
  const r = rodar(arquivos, entrada, true);
  return !!r && r.codigo === codigoEsperado && /ERROR SUMMARY: 0 errors/.test(r.erro) && /All heap blocks were freed/.test(r.erro);
}

const licaoInteligentes: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_INTELIGENTES },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ERRADA_5,
  metas: [
    {
      id: 'vazou',
      titulo: 'Ver o Valgrind achar as fichas esquecidas',
      passos: [
        'Compile e rode com a entrada da caixa: a ficha do Caio está errada, e o programa para nela.',
        'Rode valgrind --leak-check=full ./clube: as fichas da Ana e da Bia foram criadas com new e ninguém as devolveu — "definitely lost".',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'valgrind' && /definitely lost: [1-9]/.test(e.saida)),
    },
    {
      id: 'inteligente',
      titulo: 'Trocar o new e o delete por std::unique_ptr',
      passos: [
        'Inclua o <memory>.',
        'O vetor passa a guardar donos, e não endereços: std::vector<std::unique_ptr<Ficha>> fichas;.',
        'Crie cada ficha com fichas.push_back(std::make_unique<Ficha>(nome, idade));.',
        'Percorra com for (const auto& f : fichas) f->mostrar(); — a seta continua funcionando.',
        'Apague o laço do delete: cada unique_ptr devolve a sua ficha quando o vetor sai de cena, pelo return 1 ou pelo return 0.',
        'Rode com o Valgrind, com a ficha errada e sem ela: "All heap blocks were freed" nas duas.',
      ],
      feita: ctx => semNewNemDelete(ctx.arquivos) && usaUniquePtr(ctx.arquivos)
        && escreve(ctx.arquivos, ENTRADA_5, ESPERADO_5) && escreve(ctx.arquivos, VARIANTE_5, ESPERADO_5V)
        && escreve(ctx.arquivos, ERRADA_5, ['Ficha errada: Caio'], 1)
        && memoriaLimpa(ctx.arquivos, ENTRADA_5, 0) && memoriaLimpa(ctx.arquivos, ERRADA_5, 1),
      motivo: ctx => {
        if (!semNewNemDelete(ctx.arquivos)) return 'Ainda há new ou delete no código.';
        if (!usaUniquePtr(ctx.arquivos)) return 'As fichas ainda não moram em std::unique_ptr.';
        const p = porQue(ctx.arquivos, VARIANTE_5, ESPERADO_5V) ?? porQue(ctx.arquivos, ERRADA_5, ['Ficha errada: Caio'], 1);
        if (p) return p;
        if (!memoriaLimpa(ctx.arquivos, ERRADA_5, 1)) return 'Com a ficha errada, o Valgrind ainda acha memória que não voltou.';
        return undefined;
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   6. Sobrecarga de operadores
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_6 = '3\n3 40\n2 35\n4 10\n';
const VARIANTE_6 = '4\n5 5\n4 59\n5 1\n6 0\n';
const TERCEIRA_6 = '2\n1 50\n2 30\n';
const ESPERADO_6 = ['Total: 10:25', 'Melhor volta: 2:35'];
const ESPERADO_6V = ['Total: 21:05', 'Melhor volta: 4:59'];
const ESPERADO_63 = ['Total: 4:20', 'Melhor volta: 1:50'];

const temOperador = (arquivos: PastaCpp, op: RegExp) => op.test(codigo(arquivos));
const MAIS = /\boperator\s*\+\s*\(/;
const MENOR = /\boperator\s*<\s*\(/;
const SAIDA = /\boperator\s*<<\s*\(\s*(std::)?ostream\s*&/;

/** A linha `n` da saída nas entradas dadas. */
function linhaDaSaida(arquivos: PastaCpp, n: number, casos: [string, string[]][]): boolean {
  if (!limpo(arquivos)) return false;
  return casos.every(([e, esp]) => {
    const r = rodar(arquivos, e);
    return !!r && r.codigo === 0 && !r.limite && linhas(r.saida)[n] === esp[n];
  });
}

const licaoSobrecarga: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_SOBRECARGA },
  editaveis: ['main.cpp'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_6,
  metas: [
    {
      id: 'mais',
      titulo: 'Somar tempos com +',
      passos: [
        'Troque a função somar por Tempo operator+(const Tempo& a, const Tempo& b).',
        'Some os segundos; o que passar de 60 vira minuto: s / 60 vai para os minutos e s % 60 fica nos segundos.',
        'No main, total = total + v; — e apague a função somar.',
        'Rode: "Total: 10:25".',
      ],
      feita: ctx => temOperador(ctx.arquivos, MAIS) && !/\bsomar\s*\(/.test(codigo(ctx.arquivos))
        && linhaDaSaida(ctx.arquivos, 0, [[ENTRADA_6, ESPERADO_6], [TERCEIRA_6, ESPERADO_63]]),
      motivo: ctx => (!temOperador(ctx.arquivos, MAIS) ? 'Tempo ainda não tem operator+.'
        : /\bsomar\s*\(/.test(codigo(ctx.arquivos)) ? 'A função somar ainda está no código.'
          : porQue(ctx.arquivos, TERCEIRA_6, ESPERADO_63.slice(0, 1))),
    },
    {
      id: 'menor',
      titulo: 'Comparar tempos com <',
      passos: [
        'Escreva bool operator<(const Tempo& a, const Tempo& b): compare os dois em segundos, min * 60 + seg.',
        'No main, guarde a melhor volta: comece com voltas[0] e troque sempre que v < melhor.',
        'Escreva a segunda linha: "Melhor volta: " e a volta.',
      ],
      feita: ctx => temOperador(ctx.arquivos, MENOR)
        && linhaDaSaida(ctx.arquivos, 1, [[ENTRADA_6, ESPERADO_6], [TERCEIRA_6, ESPERADO_63]]),
      motivo: ctx => (!temOperador(ctx.arquivos, MENOR) ? 'Tempo ainda não tem operator<.' : porQue(ctx.arquivos, ENTRADA_6, ESPERADO_6)),
    },
    {
      id: 'saida',
      titulo: 'Escrever tempos com <<',
      passos: [
        'Troque mostrar por std::ostream& operator<<(std::ostream& o, const Tempo& t), que escreve no o e devolve o.',
        'Os segundos abaixo de 10 levam o zero: 21:05, e não 21:5.',
        'No main, std::cout << "Total: " << total << std::endl; — e apague mostrar.',
      ],
      feita: ctx => temOperador(ctx.arquivos, SAIDA) && !/\bmostrar\s*\(/.test(codigo(ctx.arquivos))
        && [[ENTRADA_6, ESPERADO_6], [VARIANTE_6, ESPERADO_6V], [TERCEIRA_6, ESPERADO_63]].every(([e, esp]) => escreve(ctx.arquivos, e as string, esp as string[])),
      motivo: ctx => (!temOperador(ctx.arquivos, SAIDA) ? 'Tempo ainda não tem operator<< para o std::ostream.'
        : /\bmostrar\s*\(/.test(codigo(ctx.arquivos)) ? 'A função mostrar ainda está no código.'
          : porQue(ctx.arquivos, VARIANTE_6, ESPERADO_6V)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   7. Medir o tempo
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_7 = '600 300\n';
const VARIANTE_7 = '900 400\n';

/** Quantas consultas acham alguém na lista, pela mesma conta do programa. */
export function achados7(n: number, m: number): number {
  const inscritos = new Set<number>();
  for (let i = 0; i < n; i++) inscritos.add((i * 7919) % (2 * n));
  let k = 0;
  for (let j = 0; j < m; j++) if (inscritos.has((j * 104729) % (2 * n))) k++;
  return k;
}

const LISTA = /^Na lista: (\d+) achados em (\d+) us$/;
const CONJUNTO = /^No conjunto: (\d+) achados em (\d+) us$/;

/** O que o programa de agora escreve, já lido: os achados e os tempos das duas soluções. */
function medicao(arquivos: PastaCpp, entrada: string): { lista?: [number, number]; conjunto?: [number, number] } | null {
  if (!limpo(arquivos)) return null;
  const r = rodar(arquivos, entrada);
  if (!r || r.codigo !== 0 || r.limite) return null;
  const l = linhas(r.saida);
  const a = l.map(x => LISTA.exec(x)).find(Boolean);
  const b = l.map(x => CONJUNTO.exec(x)).find(Boolean);
  return {
    ...(a ? { lista: [Number(a[1]), Number(a[2])] as [number, number] } : {}),
    ...(b ? { conjunto: [Number(b[1]), Number(b[2])] as [number, number] } : {}),
  };
}

const mede = (arquivos: PastaCpp) => {
  const t = codigo(arquivos);
  return (t.match(/steady_clock\s*::\s*now\s*\(/g) ?? []).length >= 2 && /duration_cast\s*</.test(t);
};
const usaSet = (arquivos: PastaCpp) => /\b(std::)?set\s*</.test(codigo(arquivos));

const [N7, M7] = [600, 300];
const [N7V, M7V] = [900, 400];

const MEDICAO_INICIAL = `Na lista:
No conjunto:

Por que um é mais rápido que o outro:
`;

const licaoTempo: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_TEMPO, 'medicao.txt': MEDICAO_INICIAL },
  editaveis: ['main.cpp', 'medicao.txt'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_7,
  conferirDepoisDe: 400,
  metas: [
    {
      id: 'mediu',
      titulo: 'Medir a busca na lista',
      passos: [
        'Inclua o <chrono> e escreva using namespace std::chrono; depois dos includes.',
        'Antes do laço: auto t0 = steady_clock::now(); — e depois dele, auto t1 = steady_clock::now();.',
        'O tempo é duration_cast<microseconds>(t1 - t0).count(). Escreva "Na lista: <achados> achados em <tempo> us".',
        'Rode duas vezes com entradas diferentes: a lista maior leva mais tempo.',
      ],
      feita: ctx => {
        if (!mede(ctx.arquivos)) return false;
        const a = medicao(ctx.arquivos, ENTRADA_7)?.lista;
        const b = medicao(ctx.arquivos, VARIANTE_7)?.lista;
        return !!a && !!b && a[0] === achados7(N7, M7) && b[0] === achados7(N7V, M7V) && a[1] > 0 && b[1] > a[1];
      },
      motivo: ctx => {
        if (!mede(ctx.arquivos)) return 'O programa ainda não marca o tempo com steady_clock::now() antes e depois, nem o converte com duration_cast.';
        const m = medicao(ctx.arquivos, ENTRADA_7);
        if (!m) return porQue(ctx.arquivos, ENTRADA_7, []);
        if (!m.lista) return 'Nenhuma linha diz "Na lista: <achados> achados em <tempo> us".';
        return undefined;
      },
    },
    {
      id: 'conjunto',
      titulo: 'Escrever e medir a solução com std::set',
      passos: [
        'Inclua o <set>. Depois da medição da lista, crie std::set<int> conjunto(inscritos.begin(), inscritos.end());.',
        'Conte as consultas com conjunto.count(c) > 0, e meça desde antes de montar o conjunto até o fim da contagem.',
        'Escreva "No conjunto: <achados> achados em <tempo> us". Os achados têm de ser os mesmos da lista.',
      ],
      feita: ctx => {
        if (!usaSet(ctx.arquivos) || !mede(ctx.arquivos)) return false;
        return [[ENTRADA_7, N7, M7], [VARIANTE_7, N7V, M7V]].every(([e, n, m]) => {
          const r = medicao(ctx.arquivos, e as string);
          const k = achados7(n as number, m as number);
          return !!r?.lista && !!r.conjunto && r.lista[0] === k && r.conjunto[0] === k && r.conjunto[1] > 0 && r.conjunto[1] < r.lista[1];
        });
      },
      motivo: ctx => {
        if (!usaSet(ctx.arquivos)) return 'Ainda não há um std::set no programa.';
        const r = medicao(ctx.arquivos, ENTRADA_7);
        if (!r) return porQue(ctx.arquivos, ENTRADA_7, []);
        if (!r.conjunto) return 'Nenhuma linha diz "No conjunto: <achados> achados em <tempo> us".';
        if (r.conjunto[0] !== achados7(N7, M7)) return 'O conjunto acha um número diferente do da lista: as duas soluções respondem à mesma pergunta.';
        if (r.lista && r.conjunto[1] >= r.lista[1]) return 'Com esta medição, o conjunto não saiu mais rápido: confira onde o relógio começa e termina.';
        return undefined;
      },
    },
    {
      id: 'justificou',
      titulo: 'Escrever a medição e o porquê em medicao.txt',
      passos: [
        'Rode o programa com a entrada da caixa e copie para medicao.txt os dois tempos que ele escreveu.',
        'Embaixo, explique a diferença com suas palavras: quantas comparações a lista faz para cada consulta, e quantas o conjunto faz.',
        'Pelo menos umas vinte palavras na explicação.',
      ],
      feita: ctx => {
        const r = medicao(ctx.arquivos, ENTRADA_7);
        const t = ctx.arquivos['medicao.txt'] ?? '';
        if (!r?.lista || !r.conjunto) return false;
        const numeros = numerosDe(t);
        return numeros.includes(String(r.lista[1])) && numeros.includes(String(r.conjunto[1]))
          && /compar/i.test(t) && palavras(t) - palavras(MEDICAO_INICIAL) >= 20;
      },
      motivo: ctx => {
        const r = medicao(ctx.arquivos, ENTRADA_7);
        const t = ctx.arquivos['medicao.txt'] ?? '';
        if (!r?.lista || !r.conjunto) return 'Primeiro o programa precisa escrever as duas medições.';
        const numeros = numerosDe(t);
        if (!numeros.includes(String(r.lista[1])) || !numeros.includes(String(r.conjunto[1]))) return 'medicao.txt ainda não traz os dois tempos que o programa de agora mede com a entrada da lição.';
        if (!/compar/i.test(t)) return 'A explicação ainda não fala das comparações que cada solução faz.';
        return 'A explicação ainda está curta.';
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   8. Um programa de desempenho
   ──────────────────────────────────────────────────────────────────────── */

const ENTRADA_8 = '500 7\n';
const PEQUENAS_8 = ['300 11\n', '400 5\n'];
const GRANDE_8 = '10000 3\n';
const METADE_8 = '5000 3\n';
/** O teto de passos da conferência do grande: a solução rápida cabe com folga, a de laço dentro de laço não. */
const LIMITE_DO_GRANDE = 1_000_000;
/** O campori inteiro tem de sair em menos de 10 ms, medidos pelo próprio programa. */
const TETO_DO_GRANDE_US = 10_000;

/** O que o programa tem de responder, pela mesma conta do gerador. */
export function resultado8(n: number, semente: number): [string, string] {
  let x = semente >>> 0;
  const vezes = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const p = Math.floor(x / 65536) % (Math.floor(n / 2) + 1);
    vezes.set(p, (vezes.get(p) ?? 0) + 1);
  }
  let campea = -1, max = 0;
  for (const [p, k] of [...vezes].sort((a, b) => a[0] - b[0])) if (k > max) { campea = p; max = k; }
  return [`Pulseiras diferentes: ${vezes.size}`, `Mais vezes: ${campea} (${max} passagens)`];
}

const TEMPO = /^Tempo: (\d+) us$/;
const lerEntrada = (e: string) => e.trim().split(/\s+/).map(Number) as [number, number];

/** A resposta e o tempo do programa de agora para uma entrada, ou nada se ele não terminou certo. */
function rodada8(arquivos: PastaCpp, entrada: string, limite = 2_000_000): { certo: boolean; tempo?: number; terminou: boolean } {
  if (!limpo(arquivos)) return { certo: false, terminou: false };
  const r = rodar(arquivos, entrada, false, limite);
  if (!r || r.limite || r.codigo !== 0) return { certo: false, terminou: false };
  const l = linhas(r.saida);
  const [a, b] = resultado8(...lerEntrada(entrada));
  const t = l[2] ? TEMPO.exec(l[2]) : null;
  return { certo: l.length === 3 && l[0] === a && l[1] === b && !!t, tempo: t ? Number(t[1]) : undefined, terminou: true };
}

const DESEMPENHO_INICIAL = `Tempo com 10000 3:

O que mudei para chegar lá:
`;

const licaoDesempenho: DefinicaoDaLicaoC = {
  arquivos: { 'main.cpp': MODELO_DESEMPENHO, 'desempenho.txt': DESEMPENHO_INICIAL },
  editaveis: ['main.cpp', 'desempenho.txt'],
  abre: 'main.cpp',
  compilar: MAIN,
  entrada: ENTRADA_8,
  limiteDePassos: 10_000_000,
  conferirDepoisDe: 400,
  metas: [
    {
      id: 'lento',
      titulo: 'Ver o programa não dar conta do campori',
      passos: [
        'Compile e rode com 500 7: ele acerta, e escreve quanto tempo levou.',
        'Troque a entrada para 10000 3 e rode de novo: o terminal desiste antes de ele terminar.',
        'Repare na conta: para cada passagem, o programa percorre a lista inteira de novo. Com 20 vezes mais passagens, são 400 vezes mais voltas.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && !!e.limite),
    },
    {
      id: 'rapido',
      titulo: 'Responder pelo campori inteiro em menos de 10 ms',
      passos: [
        'Conte as passagens num std::map<int, int>: vezes[p]++ para cada passagem, numa volta só.',
        'As pulseiras diferentes são vezes.size(). A campeã é a de maior contagem; percorrendo o map em ordem, guarde só quando a contagem for maior, e o empate fica com a de número menor.',
        'Deixe o relógio onde está: o tempo medido é o da conta, e não o de gerar a lista.',
        'Rode com 10000 3: o resultado tem de sair, e o "Tempo:" abaixo de 10000 us.',
      ],
      feita: ctx => {
        if (!PEQUENAS_8.every(e => rodada8(ctx.arquivos, e).certo)) return false;
        const g = rodada8(ctx.arquivos, GRANDE_8, LIMITE_DO_GRANDE);
        const m = rodada8(ctx.arquivos, METADE_8, LIMITE_DO_GRANDE);
        return g.certo && m.certo && g.tempo! < TETO_DO_GRANDE_US && m.tempo! > 0 && g.tempo! > m.tempo!;
      },
      motivo: ctx => {
        const errada = PEQUENAS_8.find(e => !rodada8(ctx.arquivos, e).certo);
        if (errada) {
          const [a, b] = resultado8(...lerEntrada(errada));
          return porQue(ctx.arquivos, errada, [a, b]) ?? `Com ${mostrarEntrada(errada)}, a saída tem de ter as duas respostas e a linha "Tempo: <n> us".`;
        }
        const g = rodada8(ctx.arquivos, GRANDE_8, LIMITE_DO_GRANDE);
        if (!g.terminou) return 'Com 10000 3, o programa ainda não termina a tempo.';
        if (!g.certo) return 'Com 10000 3, a resposta não confere.';
        if (g.tempo! >= TETO_DO_GRANDE_US) return `Com 10000 3, o programa mede ${g.tempo} us: precisa ficar abaixo de 10000.`;
        return 'O tempo escrito precisa ser o medido: com 5000 passagens ele tem de sair menor que com 10000.';
      },
    },
    {
      id: 'relatorio',
      titulo: 'Apresentar a medição em desempenho.txt',
      passos: [
        'Rode com 10000 3 e copie para desempenho.txt o tempo que o programa escreveu.',
        'Explique o que você mudou e por que ficou rápido: quantas voltas a versão antiga dava e quantas a nova dá.',
        'Pelo menos umas vinte palavras na explicação.',
      ],
      feita: ctx => {
        const g = rodada8(ctx.arquivos, GRANDE_8, LIMITE_DO_GRANDE);
        const t = ctx.arquivos['desempenho.txt'] ?? '';
        return g.certo && g.tempo !== undefined && numerosDe(t).includes(String(g.tempo))
          && /\b(map|mapa|set|conjunto|ordena|sort|volta)/i.test(t) && palavras(t) - palavras(DESEMPENHO_INICIAL) >= 20;
      },
      motivo: ctx => {
        const g = rodada8(ctx.arquivos, GRANDE_8, LIMITE_DO_GRANDE);
        const t = ctx.arquivos['desempenho.txt'] ?? '';
        if (!g.certo || g.tempo === undefined) return 'Primeiro o programa precisa responder pelas 10000 passagens.';
        if (!numerosDe(t).includes(String(g.tempo))) return `desempenho.txt ainda não traz o tempo que o programa de agora mede com 10000 3.`;
        if (!/\b(map|mapa|set|conjunto|ordena|sort|volta)/i.test(t)) return 'A explicação ainda não diz o que mudou na conta.';
        return 'A explicação ainda está curta.';
      },
    },
  ],
};

export const LICOES_DA_CC_SI002: Record<LicaoDaCcSi002, DefinicaoDaLicaoC> = {
  compilar: licaoCompilar,
  classe: licaoClasse,
  conteineres: licaoConteineres,
  modelos: licaoModelos,
  inteligentes: licaoInteligentes,
  sobrecarga: licaoSobrecarga,
  tempo: licaoTempo,
  desempenho: licaoDesempenho,
};

/** As entradas que as tarefas usam, para a trava que roda o g++ de verdade. */
export const ENTRADAS_DA_CC_SI002: Record<LicaoDaCcSi002, string[]> = {
  compilar: [ENTRADA_1, VARIANTE_1],
  classe: [ENTRADA_2, VARIANTE_2],
  conteineres: [ENTRADA_3, VARIANTE_3],
  modelos: [ENTRADA_4, VARIANTE_4],
  inteligentes: [ENTRADA_5, ERRADA_5, VARIANTE_5],
  sobrecarga: [ENTRADA_6, VARIANTE_6, TERCEIRA_6],
  tempo: [ENTRADA_7, VARIANTE_7],
  desempenho: [ENTRADA_8, ...PEQUENAS_8, METADE_8, GRANDE_8],
};
