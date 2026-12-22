import { cargoBuild, type Compilacao } from './rustCompilador';
import { ExecutorRust, ForaDoSimuladorRustExec, type ResultadoDaExecucaoRust } from './rustExecucao';
import { fontesDoRust, CARGO_TOML_DO_CLUBE, type ExecucaoDoRust, type PastaDoRust } from './terminalDoRust';
import {
  MODELO_CARGO, MODELO_POSSE, ENTRADA_POSSE, MODELO_OPTION, ENTRADA_OPTION, MODELO_RESULT, ENTRADA_RESULT, MODELO_TRACO,
  MODELO_VERIFICADOR, EXPLICACAO_INICIAL, MODELO_LISTA, ENTRADA_LISTA, COMPARACAO_INICIAL, MEMBROS_CSV, MODELO_PROJETO,
  README_INICIAL, OUTRO_CSV,
} from './modelosDaCcSi004';

/**
 * As oito lições de fazer da CC-SI004 — Rust —, e o que cada uma cobra.
 *
 * É o arranjo da CC-SI001 e da CC-SI003 com o cargo no lugar do gcc e do go:
 * as tarefas compilam e rodam o código de agora por baixo, com entradas que a
 * pessoa não escolheu, e a **variante** troca a entrada, o arquivo ou o `main`
 * para que a saída escrita à mão não passe. O **gesto** — ver o rustc recusar
 * com o código de erro da lição, ver o unwrap cair, ver o executável velho
 * rodar — vem do que o terminal rodou.
 *
 * Duas coisas daqui não têm par nas veredas anteriores:
 *
 * - **a recusa é a metade da lição.** O verificador de empréstimos acusa na
 *   compilação o que em C só apareceria rodando, e a tarefa de ver o erro pede
 *   o código dele (E0382, E0502, E0597), e não só "não compilou";
 * - **o impl se confere com outro main.** Os tipos e os impl são da pessoa, e
 *   o main é trocado por um de outro clube (`trocarMain`): quem escreveu o
 *   resumo à mão, com os nomes da lição, acerta a lição e erra este.
 */

export type LicaoDaCcSi004 = 'cargo' | 'posse' | 'option' | 'result' | 'traco' | 'verificador' | 'lista' | 'projeto';

export interface ContextoDoRust {
  arquivos: PastaDoRust;
  /** O que o terminal rodou, do mais antigo ao mais novo. */
  execucoes: ExecucaoDoRust[];
}

export interface MetaDoRust {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoRust) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoRust) => string | undefined;
}

export interface DefinicaoDaLicaoRust {
  arquivos: PastaDoRust;
  editaveis: string[];
  abre: string;
  /** Os comandos que viram botão na barra do terminal. */
  botoes: string[];
  /** O que o programa lê do teclado — a caixa de entrada em cima do terminal. */
  entrada?: string;
  metas: MetaDoRust[];
}

/** As entradas de outro clube, que separam o programa certo da saída escrita à mão. */
export const VARIANTES_DA_CC_SI004 = {
  posse: ['Zé\nLu\n', 'Rita\nOtávio\nSol\nIgor\nMara\n'],
  option: ['Davi\nCaio\nAna\nXuxa\n', 'Bia\nBia\nZeca\n'],
  result: ['Lia;10\n;9\nMano;abc\nNina;15\n\nOtto;13\n', 'Ana;12\n'],
  lista: [
    '=\n+ Ana\n+ Bia\n+ Caio\n=\n', '+ Zeca\n=\n+ Yara\n=\n', '+ Ana\n+ Bia\n? Bia\n? Ana\n? Zeca\n', '? Ana\n',
    '+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n',
  ],
  projeto: [[], ['membros.csv'], ['membros.csv', 'Falcão'], ['faltando.csv'], ['membros.csv', 'Onça'], ['outro.csv'], ['outro.csv', 'Onça']],
};

/* ────────────────────────────────────────────────────────────────────────
   Compilar e rodar por baixo, guardado pelo código
   ──────────────────────────────────────────────────────────────────────── */

const memoria = new Map<string, unknown>();
function lembrar<T>(chave: string, f: () => T): T {
  if (memoria.has(chave)) return memoria.get(chave) as T;
  const v = f();
  if (memoria.size > 300) memoria.clear();
  memoria.set(chave, v);
  return v;
}

export function compilacao(codigoFonte: string): Compilacao {
  return lembrar(`c|${codigoFonte}`, () => cargoBuild({ 'src/main.rs': codigoFonte }).compilacao);
}

interface OpcoesDeRodar { entrada?: string; args?: string[]; arquivos?: PastaDoRust }

/** O programa rodado por baixo; null quando ele não compila. */
export function rodar(codigoFonte: string, op: OpcoesDeRodar = {}): ResultadoDaExecucaoRust | null {
  const c = compilacao(codigoFonte);
  if (!c.ok || !c.programa) return null;
  return lembrar(`r|${JSON.stringify(op)}|${codigoFonte}`, () => {
    try {
      return new ExecutorRust(c.programa!, c.fontes, { entrada: op.entrada ?? '', args: op.args, arquivos: op.arquivos, limiteDePassos: 3_000_000 }).executar();
    } catch (e) {
      if (e instanceof ForaDoSimuladorRustExec) return null;
      throw e;
    }
  });
}

/** A saída sem espaço no fim das linhas e sem linha vazia no fim. */
export const linhas = (t: string) => t.replace(/[ \t]+$/gm, '').replace(/\n+$/, '').split('\n');

const principal = (ctx: { arquivos: PastaDoRust }) => ctx.arquivos['src/main.rs'] ?? '';

/** O programa termina com 0 e escreve exatamente estas linhas (com `filtro`, só as linhas que passam). */
function escreve(codigoFonte: string, esperado: string[], op: OpcoesDeRodar = {}, filtro?: (l: string) => boolean): boolean {
  const r = rodar(codigoFonte, op);
  if (!r || r.codigo !== 0 || r.limite) return false;
  const tem = linhas(r.saida).filter(l => !filtro || filtro(l));
  return tem.join('\n') === esperado.join('\n');
}

/** O que dizer quando o código de agora não passa: a primeira coisa que falta. */
function porQue(codigoFonte: string, esperado: string[], op: OpcoesDeRodar = {}, filtro?: (l: string) => boolean): string | undefined {
  const c = compilacao(codigoFonte);
  if (c.foraDoSimulador) return c.foraDoSimulador;
  if (!c.ok) return 'O programa de agora não compila: rode cargo build e leia o erro.';
  const r = rodar(codigoFonte, op);
  if (!r) return undefined;
  const com = op.entrada ? ` com a entrada ${JSON.stringify(op.entrada.trim())}` : op.args ? ` com cargo run -- ${op.args.join(' ')}` : '';
  if (r.limite) return 'O programa não termina: há um laço que nunca acaba.';
  if (/panicked/.test(r.erro)) return `O programa entra em pânico${com}: ${r.erro.split('\n').find(l => l && !l.startsWith('thread') && !l.startsWith('note:')) ?? ''}`;
  if (r.codigo !== 0) return `O programa termina com o código ${r.codigo}${com}, e não 0.`;
  const tem = linhas(r.saida).filter(l => !filtro || filtro(l));
  const i = esperado.findIndex((l, k) => tem[k] !== l);
  if (i >= 0) return `A linha ${i + 1}${com} devia ser "${esperado[i]}" e saiu "${tem[i] ?? '(nada)'}".`;
  if (tem.length > esperado.length) return `Sai uma linha a mais${com}: "${tem[esperado.length]}".`;
  return undefined;
}

/** O gesto aconteceu, em qualquer versão do código. */
const fez = (ctx: ContextoDoRust, f: (e: ExecucaoDoRust) => boolean) => ctx.execucoes.some(f);
const rodouAlgo = (e: ExecucaoDoRust) => (e.comando === 'run' || e.comando === 'rodar') && e.compilou;

/** O código sem os comentários, para as conferências que leem o texto. */
export const semComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');
const codigo = (ctx: { arquivos: PastaDoRust }) => semComentarios(principal(ctx));

/** O corpo de uma fn pelo nome, do começo da assinatura ao fecha-chave. */
export function corpoDaFn(texto: string, nome: string): string {
  const i = texto.search(new RegExp(`\\bfn\\s+${nome}\\b`));
  if (i < 0) return '';
  const abre = texto.indexOf('{', i);
  if (abre < 0) return '';
  let nivel = 0;
  for (let j = abre; j < texto.length; j++) {
    if (texto[j] === '{') nivel++;
    else if (texto[j] === '}' && --nivel === 0) return texto.slice(i, j + 1);
  }
  return texto.slice(i);
}

/** A posição da fn main no texto, do começo da assinatura ao fecha-chave. */
function ondeEstaAMain(texto: string): [number, number] | null {
  const i = texto.search(/\bfn\s+main\s*\(\s*\)\s*\{/);
  if (i < 0) return null;
  let nivel = 0;
  for (let j = texto.indexOf('{', i); j < texto.length; j++) {
    if (texto[j] === '{') nivel++;
    else if (texto[j] === '}' && --nivel === 0) return [i, j + 1];
  }
  return null;
}

/** O programa com outro main no lugar do dele: os tipos e os impl continuam os da pessoa. */
export function trocarMain(texto: string, main: string): string {
  const p = ondeEstaAMain(texto);
  if (!p) return texto;
  return texto.slice(0, p[0]) + main.trim() + texto.slice(p[1]);
}

const palavrasDe = (t: string) => t.split(/\s+/).filter(p => /\p{L}/u.test(p)).length;

/** As seções de um Markdown pelo título de segundo nível. */
function secoes(md: string): Map<string, string> {
  const out = new Map<string, string>();
  let atual: string | null = null;
  for (const l of md.split('\n')) {
    const m = l.match(/^##\s+(.*)$/);
    if (m) { atual = m[1].trim(); out.set(atual, ''); continue; }
    if (atual) out.set(atual, `${out.get(atual)}${l}\n`);
  }
  return out;
}

/* ────────────────────────────────────────────────────────────────────────
   1. Do cargo init ao executável
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_1 = ['Clube Pioneiros', '1. Águia', '2. Falcão', '3. Gavião', '4. Tucano', '4 unidades'];

const licaoCargo: DefinicaoDaLicaoRust = {
  arquivos: { 'src/main.rs': MODELO_CARGO },
  editaveis: ['src/main.rs'],
  abre: 'src/main.rs',
  botoes: ['cargo init', 'cargo build', './target/debug/clube', 'cargo run'],
  metas: [
    {
      id: 'pacote',
      titulo: 'Criar o pacote clube',
      passos: [
        'Aperte "cargo init", ou digite o comando no terminal.',
        'O Cargo.toml aparece na lateral: é ele que diz ao cargo que esta pasta é um pacote, e como ele se chama. O src/main.rs que já estava lá continua igual.',
      ],
      feita: ctx => /^\s*name\s*=\s*"clube"\s*$/m.test(ctx.arquivos['Cargo.toml'] ?? ''),
    },
    {
      id: 'recusou',
      titulo: 'Ver o rustc recusar antes de rodar',
      passos: [
        'Depois do cargo init, aperte "cargo build".',
        'Leia o erro E0384: o total foi criado sem mut, e em Rust uma variável não muda a menos que se diga que ela muda. Nenhuma linha do programa rodou.',
      ],
      feita: ctx => fez(ctx, e => !e.compilou && e.erros.includes('E0384')),
    },
    {
      id: 'executavel',
      titulo: 'Compilar e rodar o executável',
      passos: [
        'Escreva let mut total = 0; no lugar de let total = 0;.',
        'Aperte "cargo build": aparece target na lateral, e o executável mora em target/debug/clube.',
        'Aperte "./target/debug/clube" e compare com a saída do comentário.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou === e.fontes && e.codigo === 0 && linhas(e.saidaDoPrograma).join('\n') === SAIDA_1.join('\n')),
      motivo: ctx => (fez(ctx, e => e.comando === 'rodar')
        ? 'O ./target/debug/clube ainda não escreveu a saída do comentário — ou o executável que rodou é de antes da última mudança.'
        : porQue(principal(ctx), SAIDA_1)),
    },
    {
      id: 'velho',
      titulo: 'Ver o executável velho rodar',
      passos: [
        'Depois de compilar, mude no código o nome do clube para o do seu clube.',
        'Sem compilar, aperte "./target/debug/clube": sai o nome antigo. O executável é o que o último cargo build gerou, e não o código que está no editor.',
        'Aperte "cargo run": ele compila o que mudou e roda o novo.',
      ],
      feita: ctx => fez(ctx, e => e.comando === 'rodar' && e.rodou !== e.fontes),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   2. Posse: transferir e emprestar
   ──────────────────────────────────────────────────────────────────────── */

function saidaDaPosse(nomes: string[]): string[] {
  const todos = [...nomes, 'Diretor Paulo'];
  return [`Inscritos: ${nomes.length}`, ...nomes.map(n => `- ${n}`), `Inscritos: ${todos.length}`, ...todos.map(n => `- ${n}`), `Inscrições encerradas com ${todos.length} nomes.`];
}
const ENTRADAS_POSSE = [ENTRADA_POSSE, ...VARIANTES_DA_CC_SI004.posse];
const nomesDe = (entrada: string) => entrada.split('\n').map(l => l.trim()).filter(Boolean);
const posseCerta = (ctx: ContextoDoRust) => ENTRADAS_POSSE.every(e => escreve(principal(ctx), saidaDaPosse(nomesDe(e)), { entrada: e }));
const porQueDaPosse = (ctx: ContextoDoRust) => {
  for (const e of ENTRADAS_POSSE) {
    const m = porQue(principal(ctx), saidaDaPosse(nomesDe(e)), { entrada: e });
    if (m) return m;
  }
  return undefined;
};
/** Copiar a lista inteira esconde o problema: o clone resolve o compilador e não ensina nada. */
const semClone = (ctx: ContextoDoRust) => !/\.clone\s*\(|\.to_vec\s*\(/.test(codigo(ctx));
const assinatura = (ctx: ContextoDoRust, nome: string) => (codigo(ctx).match(new RegExp(`\\bfn\\s+${nome}\\s*\\(\\s*\\w+\\s*:\\s*([^,)]+)`)) ?? [])[1]?.trim() ?? '';

const licaoPosse: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_POSSE },
  editaveis: ['src/main.rs'],
  abre: 'src/main.rs',
  botoes: ['cargo build', 'cargo run'],
  entrada: ENTRADA_POSSE,
  metas: [
    {
      id: 'movido',
      titulo: 'Ver o valor movido',
      passos: [
        'Aperte "cargo build" e leia o erro E0382, "use of moved value".',
        'mostrar(lista) entregou a lista para mostrar, que a jogou fora no fim. Na linha seguinte, main não tem mais lista nenhuma para entregar a inscrever.',
      ],
      feita: ctx => fez(ctx, e => !e.compilou && e.erros.includes('E0382')),
    },
    {
      id: 'emprestar',
      titulo: 'Emprestar para ler',
      passos: [
        'Troque o parâmetro de mostrar por uma referência: lista: &Vec<String>, ou melhor, lista: &[String].',
        'Na chamada, empreste: mostrar(&lista). A lista continua sendo de main.',
      ],
      feita: ctx => /^&\s*(?!mut\b)/.test(assinatura(ctx, 'mostrar')) && semClone(ctx) && posseCerta(ctx),
      motivo: ctx => (!semClone(ctx) ? 'O código usa clone ou to_vec: copiar a lista inteira esconde o problema. Empreste em vez de copiar.' : porQueDaPosse(ctx)),
    },
    {
      id: 'mudar',
      titulo: 'Emprestar para mudar',
      passos: [
        'inscrever acrescenta um nome: ela precisa de um empréstimo que deixe mudar. Escreva lista: &mut Vec<String>.',
        'Na chamada, inscrever(&mut lista, "Diretor Paulo"). O mut da variável em main é o que permite esse empréstimo.',
      ],
      feita: ctx => /^&\s*mut\b/.test(assinatura(ctx, 'inscrever')) && semClone(ctx) && posseCerta(ctx),
      motivo: porQueDaPosse,
    },
    {
      id: 'transferir',
      titulo: 'Transferir a posse no fim',
      passos: [
        'encerrar é a última a usar a lista: ela pode receber a lista inteira, Vec<String>, sem &.',
        'Chame encerrar(lista) por último. Depois dela, main não tem mais a lista — e não precisa.',
      ],
      feita: ctx => /^Vec\s*</.test(assinatura(ctx, 'encerrar')) && /\bencerrar\s*\(\s*lista\s*\)/.test(corpoDaFn(codigo(ctx), 'main'))
        && semClone(ctx) && posseCerta(ctx),
      motivo: ctx => (!/^Vec\s*</.test(assinatura(ctx, 'encerrar')) ? 'encerrar não recebe mais a lista por valor: a lição pede que ela fique com a posse.' : porQueDaPosse(ctx)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   3. Option
   ──────────────────────────────────────────────────────────────────────── */

const MEMBROS_DA_OPTION: Record<string, [string, string | null]> = {
  Ana: ['Águia', 'Aninha'], Bia: ['Falcão', null], Caio: ['Gavião', 'Caiozinho'], Davi: ['Tucano', null],
};
const saidaDaOption = (entrada: string) => nomesDe(entrada).map(n => {
  const m = MEMBROS_DA_OPTION[n];
  if (!m) return `${n}: não é membro`;
  return m[1] ? `${n} (${m[1]}): ${m[0]}` : `${n}: ${m[0]}`;
});
const ENTRADAS_OPTION = [ENTRADA_OPTION, ...VARIANTES_DA_CC_SI004.option];
/** Os unwrap e expect que sobram, tirando o da leitura da linha. */
const unwrapsQueSobram = (ctx: ContextoDoRust) => (codigo(ctx).replace(/\blinha\s*\.\s*unwrap\s*\(\s*\)/g, '').match(/\.\s*(unwrap|expect)\s*\(/g) ?? []).length;

const licaoOption: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_OPTION },
  editaveis: ['src/main.rs'],
  abre: 'src/main.rs',
  botoes: ['cargo run'],
  entrada: ENTRADA_OPTION,
  metas: [
    {
      id: 'panico',
      titulo: 'Ver o unwrap cair',
      passos: [
        'Aperte "cargo run" com a entrada da caixa.',
        'O programa escreve a Ana e cai na Bia: ela não tem apelido, e unwrap num None é pânico. O código 101 é o do pânico.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && /called `Option::unwrap\(\)` on a `None` value/.test(e.erroDoPrograma)),
    },
    {
      id: 'procurar',
      titulo: 'Tratar o nome que não está na lista',
      passos: [
        'procurar devolve Option<&Membro>: Some com o membro, ou None. Troque o unwrap por um match com os dois braços.',
        'No braço None, escreva "Zeca: não é membro" — com o nome que veio na entrada.',
      ],
      feita: ctx => ['Zeca\nAna\nXuxa\n', 'Caio\nOtto\n'].every(e => escreve(principal(ctx), saidaDaOption(e), { entrada: e })),
      motivo: ctx => porQue(principal(ctx), saidaDaOption('Zeca\nAna\nXuxa\n'), { entrada: 'Zeca\nAna\nXuxa\n' }),
    },
    {
      id: 'apelido',
      titulo: 'Mostrar o apelido só quando existe',
      passos: [
        'apelido é Option<String>. Em vez do unwrap, faça um match em &m.apelido (ou if let Some(apelido) = &m.apelido).',
        'Com apelido: "Ana (Aninha): Águia". Sem: "Bia: Falcão".',
      ],
      feita: ctx => ENTRADAS_OPTION.every(e => escreve(principal(ctx), saidaDaOption(e), { entrada: e })),
      motivo: ctx => {
        for (const e of ENTRADAS_OPTION) { const m = porQue(principal(ctx), saidaDaOption(e), { entrada: e }); if (m) return m; }
        return undefined;
      },
    },
    {
      id: 'semUnwrap',
      titulo: 'Nenhum unwrap onde pode faltar valor',
      passos: [
        'Procure os unwrap e expect que sobraram: cada um é um lugar onde o programa ainda pode cair.',
        'O da leitura da linha (linha.unwrap()) pode ficar.',
      ],
      feita: ctx => unwrapsQueSobram(ctx) === 0 && ENTRADAS_OPTION.every(e => escreve(principal(ctx), saidaDaOption(e), { entrada: e })),
      motivo: ctx => (unwrapsQueSobram(ctx) ? `Ainda há ${unwrapsQueSobram(ctx)} unwrap ou expect além do da leitura da linha.` : undefined),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   4. Result
   ──────────────────────────────────────────────────────────────────────── */

function saidaDoResult(entrada: string): string[] {
  const out: string[] = [];
  let soma = 0;
  let n = 0;
  entrada.replace(/\n$/, '').split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    const k = l.indexOf(';');
    if (k < 0) { out.push(`linha ${i + 1} ignorada: falta o ponto e vírgula`); return; }
    const idade = l.slice(k + 1).trim();
    if (!/^\+?\d+$/.test(idade)) { out.push(`linha ${i + 1} ignorada: idade inválida "${idade}"`); return; }
    soma += Number(idade);
    n++;
  });
  out.push(`${n} membros, média ${(soma / n).toFixed(2)}`);
  return out;
}
const ENTRADAS_RESULT = [ENTRADA_RESULT, ...VARIANTES_DA_CC_SI004.result];
const corpoDeLerLinha = (ctx: ContextoDoRust) => corpoDaFn(codigo(ctx), 'ler_linha');

const licaoResult: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_RESULT },
  editaveis: ['src/main.rs'],
  abre: 'src/main.rs',
  botoes: ['cargo run'],
  entrada: ENTRADA_RESULT,
  metas: [
    {
      id: 'panico',
      titulo: 'Ver o parse cair',
      passos: [
        'Aperte "cargo run" com a entrada da caixa.',
        'A linha "Caio;doze" derruba tudo: o parse devolveu Err, e o unwrap transformou o erro em pânico. As linhas boas que vinham depois nunca foram somadas.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && /called `Result::unwrap\(\)` on an `Err` value/.test(e.erroDoPrograma)),
    },
    {
      id: 'devolve',
      titulo: 'Fazer ler_linha devolver Result',
      passos: [
        'Escreva fn ler_linha(linha: &str) -> Result<(String, u32), String>.',
        'No fim, Ok((nome.trim().to_string(), idade)). Quem decide o que fazer com o erro passa a ser quem chama.',
        'Dentro de ler_linha, nenhum unwrap nem expect.',
      ],
      feita: ctx => /\bfn\s+ler_linha[^{]*->\s*Result\s*</.test(corpoDeLerLinha(ctx)) && !/\.\s*(unwrap|expect)\s*\(/.test(corpoDeLerLinha(ctx))
        && compilacao(principal(ctx)).ok,
      motivo: ctx => (/\.\s*(unwrap|expect)\s*\(/.test(corpoDeLerLinha(ctx)) ? 'Ainda há unwrap ou expect dentro de ler_linha.'
        : /->\s*Result/.test(corpoDeLerLinha(ctx)) && !compilacao(principal(ctx)).ok ? 'O programa de agora não compila: rode cargo build e leia o erro.' : undefined),
    },
    {
      id: 'interrogacao',
      titulo: 'Passar o erro adiante com o ?',
      passos: [
        'O split_once devolve Option: transforme em Result com .ok_or(String::from("falta o ponto e vírgula")) e ponha o ? no fim.',
        'O parse devolve Result com outro tipo de erro: troque a mensagem com .map_err(|_| format!("idade inválida \\"{}\\"", idade.trim())) e ponha o ?.',
        'O ? devolve o Err na hora, e só segue com o valor quando é Ok.',
      ],
      feita: ctx => /\?\s*;/.test(corpoDeLerLinha(ctx)) && compilacao(principal(ctx)).ok,
    },
    {
      id: 'ignorar',
      titulo: 'Somar as boas e avisar das ruins',
      passos: [
        'Em main, faça um match no que ler_linha devolve: Ok soma, Err escreve "linha 3 ignorada: ..." com o erro.',
        'O número da linha vem de .enumerate() nas linhas da entrada: o primeiro é 0, então escreva i + 1.',
      ],
      feita: ctx => ENTRADAS_RESULT.every(e => escreve(principal(ctx), saidaDoResult(e), { entrada: e })),
      motivo: ctx => {
        for (const e of ENTRADAS_RESULT) { const m = porQue(principal(ctx), saidaDoResult(e), { entrada: e }); if (m) return m; }
        return undefined;
      },
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   5. Traços
   ──────────────────────────────────────────────────────────────────────── */

interface Clube { unidades: { nome: string; membros: [string, number][] }[] }
const CLUBES_DO_TRACO: Clube[] = [
  { unidades: [{ nome: 'Águia', membros: [['Ana', 12], ['Bia', 11]] }, { nome: 'Falcão', membros: [['Caio', 13]] }] },
  { unidades: [{ nome: 'Tucano', membros: [['Davi', 14], ['Eva', 10], ['Fábio', 12]] }, { nome: 'Lobo', membros: [] }] },
];

function dadosDoClube(c: Clube): string {
  const us = c.unidades.map((u, i) => `    let u${i} = Unidade {\n        nome: String::from(${JSON.stringify(u.nome)}),\n        membros: vec![${u.membros.map(([n, id]) => `Membro { nome: String::from(${JSON.stringify(n)}), idade: ${id} }`).join(', ')}],\n    };\n`).join('');
  return `${us}    let unidades = vec![${c.unidades.map((_u, i) => `u${i}`).join(', ')}];\n`;
}
/** Três mains, um por pedaço da lição: cada impl se confere sem depender dos outros. */
const MAINS = {
  membro: (c: Clube) => `fn main() {\n${dadosDoClube(c)}    mural(&unidades[0].membros);\n}\n`,
  unidade: (c: Clube) => `fn main() {\n${dadosDoClube(c)}    mural(&unidades);\n}\n`,
  display: (c: Clube) => `fn main() {\n${dadosDoClube(c)}    for u in &unidades {\n        println!("{}", u);\n    }\n}\n`,
};
const ESPERADO_TRACO = {
  membro: (c: Clube) => c.unidades[0].membros.map(([n, id]) => `* ${n}, ${id} anos`),
  unidade: (c: Clube) => c.unidades.map(u => `* Unidade ${u.nome}: ${u.membros.length} membros`),
  display: (c: Clube) => c.unidades.map(u => `${u.nome} (${u.membros.length})`),
};
const pedacoDoTraco = (ctx: ContextoDoRust, p: keyof typeof MAINS) =>
  CLUBES_DO_TRACO.every(c => escreve(trocarMain(principal(ctx), MAINS[p](c)), ESPERADO_TRACO[p](c)));
const porQueDoTraco = (ctx: ContextoDoRust, p: keyof typeof MAINS) => {
  for (const c of CLUBES_DO_TRACO) {
    const m = porQue(trocarMain(principal(ctx), MAINS[p](c)), ESPERADO_TRACO[p](c));
    if (m) return m.replace('rode cargo build e leia o erro', 'rode cargo build e leia o erro (falta o impl, ou ele não compila)');
  }
  return undefined;
};

const licaoTraco: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_TRACO },
  editaveis: ['src/main.rs'],
  abre: 'src/main.rs',
  botoes: ['cargo build', 'cargo run'],
  metas: [
    {
      id: 'recusou',
      titulo: 'Ver o limite do genérico recusar',
      passos: [
        'Aperte "cargo build" e leia o E0277: "the trait bound `Membro: Resumo` is not satisfied".',
        'mural aceita qualquer T, desde que T tenha Resumo — é o que <T: Resumo> diz. Membro ainda não tem.',
      ],
      feita: ctx => fez(ctx, e => !e.compilou && e.erros.includes('E0277')),
    },
    {
      id: 'membro',
      titulo: 'Implementar Resumo para Membro',
      passos: [
        'Escreva impl Resumo for Membro, com a fn resumo(&self) -> String dentro.',
        'Devolva format!("{}, {} anos", self.nome, self.idade).',
      ],
      feita: ctx => pedacoDoTraco(ctx, 'membro'),
      motivo: ctx => porQueDoTraco(ctx, 'membro'),
    },
    {
      id: 'unidade',
      titulo: 'Implementar Resumo para Unidade',
      passos: [
        'O mesmo traço, outro tipo: impl Resumo for Unidade.',
        'Devolva "Unidade Águia: 2 membros", com self.membros.len() para contar.',
      ],
      feita: ctx => pedacoDoTraco(ctx, 'unidade'),
      motivo: ctx => porQueDoTraco(ctx, 'unidade'),
    },
    {
      id: 'display',
      titulo: 'Implementar Display para Unidade',
      passos: [
        'O println!("{}", u) pede o traço fmt::Display, da biblioteca. Escreva impl fmt::Display for Unidade.',
        'A função é fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result, e dentro dela write!(f, "{} ({})", self.nome, self.membros.len()).',
      ],
      feita: ctx => pedacoDoTraco(ctx, 'display') && compilacao(principal(ctx)).ok,
      motivo: ctx => porQueDoTraco(ctx, 'display'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   6. Três recusas do verificador
   ──────────────────────────────────────────────────────────────────────── */

const SAIDA_6 = ['Chamada: Ana, Bia, Caio (3 nomes)', 'Primeira: Ana, agora são 3', 'Maior nome: Falcão Peregrino'];
const CONCEITO_DA_SECAO: [RegExp, RegExp, string][] = [
  [/erro\s*1/i, /mov|posse/i, 'o valor movido e a posse'],
  [/erro\s*2/i, /empr[eé]st/i, 'o empréstimo'],
  [/erro\s*3/i, /viv|vida|escopo|bloco/i, 'até onde o valor vive'],
];
function explicacaoFalta(ctx: ContextoDoRust): string | undefined {
  const s = secoes(ctx.arquivos['EXPLICACAO.md'] ?? '');
  for (const [titulo, conceito, dito] of CONCEITO_DA_SECAO) {
    const chave = [...s.keys()].find(k => titulo.test(k));
    const texto = chave ? s.get(chave)! : '';
    if (!chave) return 'Falta uma das três seções em EXPLICACAO.md: deixe os títulos ## Erro 1, ## Erro 2 e ## Erro 3.';
    if (palavrasDe(texto) < 25) return `A seção "${chave}" tem ${palavrasDe(texto)} palavras: explique em pelo menos 25.`;
    if (!conceito.test(texto)) return `A seção "${chave}" ainda não fala de ${dito}, que é o motivo da recusa.`;
  }
  return undefined;
}

const licaoVerificador: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_VERIFICADOR, 'EXPLICACAO.md': EXPLICACAO_INICIAL },
  editaveis: ['src/main.rs', 'EXPLICACAO.md'],
  abre: 'src/main.rs',
  botoes: ['cargo check', 'cargo run'],
  metas: [
    {
      id: 'tres',
      titulo: 'Ver as três recusas',
      passos: [
        'Aperte "cargo check": ele confere o programa inteiro sem gerar executável, e mostra os três erros de uma vez.',
        'E0382 em chamada, E0502 em novato, E0597 em mais_comprido. Cada um tem o lugar do problema e o lugar que o causou.',
      ],
      feita: ctx => fez(ctx, e => !e.compilou && ['E0382', 'E0502', 'E0597'].every(c => e.erros.includes(c))),
    },
    {
      id: 'conserto',
      titulo: 'Consertar sem tirar o que cada função faz',
      passos: [
        'chamada: empreste os nomes para juntar (nomes: &[String] e juntar(&nomes)), em vez de entregá-los.',
        'novato: o push pode mudar o vetor de lugar na memória. Use a primeira antes do push, ou guarde uma cópia do nome.',
        'mais_comprido: o resultado aponta para segundo, que morre no fim do bloco. Faça segundo viver até o println.',
        'Rode e compare com a saída do comentário: as três linhas continuam saindo.',
      ],
      feita: ctx => escreve(principal(ctx), SAIDA_6),
      motivo: ctx => porQue(principal(ctx), SAIDA_6),
    },
    {
      id: 'explicacao',
      titulo: 'Explicar cada recusa',
      passos: [
        'Em EXPLICACAO.md, escreva em cada seção o que o código tentava fazer, por que o Rust recusou e como você consertou.',
        'Diga o que em C aconteceria com o mesmo código: compilaria, e o problema apareceria rodando — ou nunca.',
      ],
      feita: ctx => !explicacaoFalta(ctx),
      motivo: explicacaoFalta,
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   7. A lista de chamada, em Rust
   ──────────────────────────────────────────────────────────────────────── */

/** O que a lista mostra, sem as linhas do drop: inserir, buscar e remover se conferem antes de existir o Drop. */
const semLiberado = (l: string) => !l.startsWith('liberado: ');
const CASOS_DA_LISTA = {
  inserir: [['=\n+ Ana\n+ Bia\n+ Caio\n=\n', ['(vazia)', 'Ana -> Bia -> Caio -> (fim)']], ['+ Zeca\n=\n+ Yara\n=\n', ['Zeca -> (fim)', 'Zeca -> Yara -> (fim)']]],
  buscar: [['+ Ana\n+ Bia\n? Bia\n? Ana\n? Zeca\n', ['Bia: esta', 'Ana: esta', 'Zeca: nao esta']], ['? Ana\n', ['Ana: nao esta']]],
  remover: [
    ['+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n', ['B -> C -> D -> (fim)', 'B -> D -> (fim)', 'B -> (fim)', 'Z: nao esta', '(vazia)']],
    [ENTRADA_LISTA, ['Bia: esta', 'Bia: nao esta', 'Ana -> Caio -> (fim)']],
  ],
  drop: [
    [ENTRADA_LISTA, ['Bia: esta', 'liberado: Bia', 'Bia: nao esta', 'Ana -> Caio -> (fim)', 'liberado: Ana', 'liberado: Caio']],
    ['+ A\n+ B\n+ C\n+ D\n- A\n=\n- C\n=\n- D\n=\n- Z\n- B\n=\n', [
      'liberado: A', 'B -> C -> D -> (fim)', 'liberado: C', 'B -> D -> (fim)', 'liberado: D', 'B -> (fim)', 'Z: nao esta', 'liberado: B', '(vazia)',
    ]],
  ],
} as const;
const passaNaLista = (ctx: ContextoDoRust, p: keyof typeof CASOS_DA_LISTA) =>
  CASOS_DA_LISTA[p].every(([e, s]) => escreve(principal(ctx), [...s], { entrada: e }, p === 'drop' ? undefined : semLiberado));
const porQueDaLista = (ctx: ContextoDoRust, p: keyof typeof CASOS_DA_LISTA) => {
  for (const [e, s] of CASOS_DA_LISTA[p]) { const m = porQue(principal(ctx), [...s], { entrada: e }, p === 'drop' ? undefined : semLiberado); if (m) return m; }
  return undefined;
};
const PALAVRAS_DA_COMPARACAO: [RegExp, string][] = [[/malloc/i, 'malloc'], [/\bfree\b/i, 'free'], [/\bBox\b/, 'Box'], [/\bdrop\b/i, 'drop']];
function comparacaoFalta(ctx: ContextoDoRust): string | undefined {
  const md = ctx.arquivos['COMPARACAO.md'] ?? '';
  const s = secoes(md);
  for (const titulo of ['Em C', 'Em Rust', 'O que muda para quem escreve']) {
    const chave = [...s.keys()].find(k => k.toLowerCase() === titulo.toLowerCase());
    if (!chave) return `Falta a seção "## ${titulo}" em COMPARACAO.md.`;
    if (palavrasDe(s.get(chave)!) < 20) return `A seção "${chave}" tem ${palavrasDe(s.get(chave)!)} palavras: escreva pelo menos 20.`;
  }
  const falta = PALAVRAS_DA_COMPARACAO.filter(([r]) => !r.test(md)).map(([, n]) => n);
  if (falta.length) return `A comparação ainda não fala de ${falta.join(', ')}.`;
  return undefined;
}

const licaoLista: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_LISTA, 'COMPARACAO.md': COMPARACAO_INICIAL },
  editaveis: ['src/main.rs', 'COMPARACAO.md'],
  abre: 'src/main.rs',
  botoes: ['cargo run'],
  entrada: ENTRADA_LISTA,
  metas: [
    {
      id: 'inserir',
      titulo: 'Inserir no fim',
      passos: [
        'Em inserir, comece com let mut atual = &mut self.inicio; — um empréstimo do lugar onde a lista começa.',
        'Ande com while let Some(no) = atual { atual = &mut no.proximo; } até achar o lugar vazio (None).',
        'Ponha o nó novo ali: *atual = Some(Box::new(No { nome: nome.to_string(), proximo: None })).',
        'Teste com "+ Ana", "+ Bia" e "=" na entrada.',
      ],
      feita: ctx => passaNaLista(ctx, 'inserir'),
      motivo: ctx => porQueDaLista(ctx, 'inserir'),
    },
    {
      id: 'buscar',
      titulo: 'Buscar pelo nome',
      passos: [
        'Em buscar, ande com let mut atual = &self.inicio; e while let Some(no) = atual.',
        'Compare com no.nome == nome: em Rust o == compara as letras, e não os endereços como em C.',
      ],
      feita: ctx => passaNaLista(ctx, 'buscar'),
      motivo: ctx => porQueDaLista(ctx, 'buscar'),
    },
    {
      id: 'remover',
      titulo: 'Remover do começo, do meio e do fim',
      passos: [
        'Em remover, ande com let mut atual = &mut self.inicio; num loop com match atual.',
        'Achou? let mut tirado = atual.take().unwrap(); tira o nó do lugar, e *atual = tirado.proximo.take(); religa a lista no seguinte.',
        'Teste tirando o primeiro, um do meio, o último e um que não está.',
      ],
      feita: ctx => passaNaLista(ctx, 'remover'),
      motivo: ctx => porQueDaLista(ctx, 'remover'),
    },
    {
      id: 'drop',
      titulo: 'Ver cada nó ser liberado',
      passos: [
        'Escreva impl Drop for No, com fn drop(&mut self) escrevendo println!("liberado: {}", self.nome).',
        'Rode: o nó removido é liberado na hora em que sai da lista, e os outros no fim do main — sem nenhum free no código.',
      ],
      feita: ctx => /\bimpl\s+Drop\s+for\s+No\b/.test(codigo(ctx)) && passaNaLista(ctx, 'drop'),
      motivo: ctx => porQueDaLista(ctx, 'drop'),
    },
    {
      id: 'comparacao',
      titulo: 'Comparar as duas gestões de memória',
      passos: [
        'Em COMPARACAO.md, escreva como a memória dos nós era pedida e devolvida em C (malloc e free) e o que acontecia quando alguém esquecia.',
        'Depois, quem devolve a memória em Rust (a Box e o drop) e quando: no remover e no fim do main, como a saída mostrou.',
        'Feche dizendo o que muda para quem escreve o programa.',
      ],
      feita: ctx => !comparacaoFalta(ctx),
      motivo: comparacaoFalta,
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   8. O projeto: a ferramenta clube
   ──────────────────────────────────────────────────────────────────────── */

const comOutro = (ctx: ContextoDoRust): PastaDoRust => ({ ...ctx.arquivos, 'outro.csv': OUTRO_CSV });
const rodarProjeto = (ctx: ContextoDoRust, args: string[]) => rodar(principal(ctx), { args, arquivos: comOutro(ctx) });
const RESUMOS: [string[], string[]][] = [
  [['membros.csv'], ['Águia: 3 membros, média 12.00', 'Falcão: 2 membros, média 11.50', 'Tucano: 1 membros, média 12.00']],
  [['outro.csv'], ['Tucano: 2 membros, média 13.00', 'Onça: 2 membros, média 10.50', 'Lobo: 1 membros, média 13.00']],
];
const FILTROS: [string[], string[]][] = [
  [['membros.csv', 'Falcão'], ['Falcão: 2 membros, média 11.50']],
  [['outro.csv', 'Onça'], ['Onça: 2 membros, média 10.50']],
];
const confere = (ctx: ContextoDoRust, casos: [string[], string[]][]) => casos.every(([a, s]) => {
  const r = rodarProjeto(ctx, a);
  return !!r && r.codigo === 0 && !/panicked/.test(r.erro) && linhas(r.saida).join('\n') === s.join('\n');
});
const porQueDoProjeto = (ctx: ContextoDoRust, casos: [string[], string[]][]) => {
  for (const [a, s] of casos) {
    const m = porQue(principal(ctx), s, { args: a, arquivos: comOutro(ctx) });
    if (m) return m.replace(/outro\.csv/g, 'o arquivo de outro clube');
  }
  return undefined;
};
const ERROS_DO_PROJETO: [string[], number, RegExp, string][] = [
  [[], 2, /^uso: clube <arquivo> \[unidade\]$/m, 'sem nenhum argumento, a ferramenta devia dizer "uso: clube <arquivo> [unidade]" e sair com o código 2'],
  [['faltando.csv'], 1, /^não consegui ler faltando\.csv: /m, 'com um arquivo que não existe, ela devia dizer "não consegui ler faltando.csv: ..." e sair com o código 1'],
  [['membros.csv', 'Onça'], 1, /^nenhum membro na unidade Onça$/m, 'com uma unidade sem ninguém, ela devia dizer "nenhum membro na unidade Onça" e sair com o código 1'],
];
function errosFalta(ctx: ContextoDoRust): string | undefined {
  if (!compilacao(principal(ctx)).ok) return 'O programa de agora não compila: rode cargo build e leia o erro.';
  for (const [a, cod, msg, dito] of ERROS_DO_PROJETO) {
    const r = rodarProjeto(ctx, a);
    if (!r) return undefined;
    if (/panicked/.test(r.erro)) return `A ferramenta entra em pânico com cargo run --${a.length ? ` ${a.join(' ')}` : ''}: ${dito}.`;
    if (r.codigo !== cod || !msg.test(r.erro)) return `Com cargo run --${a.length ? ` ${a.join(' ')}` : ''}, ${dito} — no canal de erro, com eprintln!.`;
  }
  return undefined;
}
const DEFEITOS: [string[], string[]][] = [
  [['membros.csv'], ['linha 6 ignorada: idade inválida "treze"']],
  [['outro.csv'], ['linha 5 ignorada: idade inválida "doze"', 'linha 9 ignorada: esperava nome;unidade;idade']],
];
const defeitosAvisados = (ctx: ContextoDoRust) => DEFEITOS.every(([a, avisos]) => {
  const r = rodarProjeto(ctx, a);
  return !!r && r.codigo === 0 && !/panicked/.test(r.erro) && avisos.every(l => linhas(r.erro).includes(l)) && !avisos.some(l => linhas(r.saida).includes(l));
});
function readmeFalta(ctx: ContextoDoRust): string | undefined {
  const md = ctx.arquivos['README.md'] ?? '';
  if (palavrasDe(md) < 40) return `O README tem ${palavrasDe(md)} palavras: explique em pelo menos 40 o que a ferramenta faz e como se usa.`;
  if (!/cargo run --\s+\S+\.csv/.test(md)) return 'O README ainda não mostra como rodar: cargo run -- seguido do arquivo.';
  if (!/cargo run --\s+\S+\.csv\s+\S+/.test(md) && !/unidade/i.test(md)) return 'O README ainda não diz como pedir uma unidade só.';
  return undefined;
}

const licaoProjeto: DefinicaoDaLicaoRust = {
  arquivos: { 'Cargo.toml': CARGO_TOML_DO_CLUBE, 'src/main.rs': MODELO_PROJETO, 'membros.csv': MEMBROS_CSV, 'README.md': README_INICIAL },
  editaveis: ['src/main.rs', 'README.md'],
  abre: 'src/main.rs',
  botoes: ['cargo build', 'cargo run -- membros.csv', 'cargo run -- membros.csv Falcão', 'cargo run'],
  metas: [
    {
      id: 'resumo',
      titulo: 'O resumo por unidade',
      passos: [
        'Leia o arquivo com fs::read_to_string(&args[1]), pule o cabeçalho com .lines().skip(1) e separe cada linha com split(\';\').',
        'Guarde as unidades num Vec de structs, na ordem em que aparecem; para cada linha, ache a unidade com iter_mut().find(...) ou crie uma nova.',
        'Escreva "Águia: 3 membros, média 12.00", com {:.2} para as duas casas.',
        'Rode "cargo run -- membros.csv". A tarefa confere também com o arquivo de outro clube.',
      ],
      feita: ctx => confere(ctx, RESUMOS),
      motivo: ctx => porQueDoProjeto(ctx, RESUMOS),
    },
    {
      id: 'filtro',
      titulo: 'Pedir uma unidade só',
      passos: [
        'O segundo argumento, quando existe, é a unidade: args.get(2) devolve Option<&String>.',
        'Com ele, escreva só a linha daquela unidade.',
      ],
      feita: ctx => confere(ctx, FILTROS),
      motivo: ctx => porQueDoProjeto(ctx, FILTROS),
    },
    {
      id: 'defeito',
      titulo: 'A linha com defeito não derruba nada',
      passos: [
        'Leia cada linha numa função que devolve Result: Err("idade inválida \\"treze\\"") quando a idade não é número, e Err("esperava nome;unidade;idade") quando faltam partes.',
        'Em main, a linha ruim vira um aviso no canal de erro — eprintln!("linha 6 ignorada: ...") — e as outras continuam.',
      ],
      feita: defeitosAvisados,
      motivo: ctx => (defeitosAvisados(ctx) ? undefined : porQueDoProjeto(ctx, RESUMOS) ?? 'A linha com defeito ainda não sai como aviso no canal de erro, com o número da linha.'),
    },
    {
      id: 'erros',
      titulo: 'Os erros de quem usa, sem pânico',
      passos: [
        'Sem o argumento do arquivo: eprintln! com o jeito de usar, e std::process::exit(2).',
        'Arquivo que não abre: faça um match no read_to_string, e no Err escreva "não consegui ler" com o erro, e exit(1).',
        'Unidade pedida que não aparece: "nenhum membro na unidade Onça", e exit(1).',
      ],
      feita: ctx => !errosFalta(ctx),
      motivo: errosFalta,
    },
    {
      id: 'readme',
      titulo: 'Escrever o README',
      passos: [
        'Diga em README.md o que a ferramenta faz, como se roda (cargo run -- membros.csv), como se pede uma unidade e o que acontece com uma linha com defeito.',
      ],
      feita: ctx => !readmeFalta(ctx),
      motivo: readmeFalta,
    },
    {
      id: 'apresentar',
      titulo: 'Rodar como na apresentação',
      passos: [
        'Com tudo pronto, rode a ferramenta no terminal com o arquivo: "cargo run -- membros.csv", e depois com uma unidade.',
        'É o que se mostra ao examinador: o comando, o resumo e o aviso da linha com defeito.',
      ],
      feita: ctx => fez(ctx, e => rodouAlgo(e) && e.rodou === e.fontes && e.codigo === 0 && e.argumentos.some(a => a.endsWith('.csv')))
        && confere(ctx, RESUMOS),
    },
  ],
};

export const LICOES_DA_CC_SI004: Record<LicaoDaCcSi004, DefinicaoDaLicaoRust> = {
  cargo: licaoCargo,
  posse: licaoPosse,
  option: licaoOption,
  result: licaoResult,
  traco: licaoTraco,
  verificador: licaoVerificador,
  lista: licaoLista,
  projeto: licaoProjeto,
};

/** As fontes do projeto como o terminal as vê: para a tarefa saber se a execução é do código de agora. */
export const fontesDaLicao = (arquivos: PastaDoRust) => fontesDoRust(arquivos);
