import { lerArquivoDart, ErroDeSintaxe, NaoSuportado, type ArquivoDart } from './dartSintaxe';
import { analisarDart, type Problema } from './dartAnalisador';
import { executarDart } from './dartExecucao';
import { linhaEColuna } from './dartLexico';
import { BIBLIOTECAS_DART, pacoteDe } from './bibliotecasDart';

/**
 * `dart run clube.dart`, no navegador.
 *
 * Três etapas, como no Dart: ler, conferir os tipos, rodar. Se a leitura ou a
 * conferência acham erro, **nada roda** — é a diferença entre uma linguagem
 * compilada e o Python ou o JavaScript, que as duas primeiras veredas
 * ensinaram, e o requisito 2.1 manda definir compilação justamente por isso.
 *
 * A pasta é um mapa de nome para texto, como a do Python e a do Node: o
 * principal e os arquivos que ele importa.
 */

export type PastaDart = Record<string, string>;

export interface ResultadoDoDart {
  saida: string;
  /** O que o terminal mostra depois da saída: os erros de compilação ou a exceção. */
  erro: string | null;
  /** Os erros que impediram de rodar; vazio quando compilou. */
  problemas: Problema[];
  semFim: boolean;
  /** As árvores lidas, para a análise das tarefas; vazio quando a leitura falhou. */
  arvores: ArquivoDart[];
}

/* As bibliotecas escritas em Dart são lidas uma vez: a árvore não muda de
   uma execução para a outra, e a análise guarda o que descobre fora dela. */
const bibliotecasLidas = new Map<string, ArquivoDart>();
function lerBiblioteca(uri: string): ArquivoDart {
  let a = bibliotecasLidas.get(uri);
  if (!a) {
    a = lerArquivoDart(uri, BIBLIOTECAS_DART[uri]);
    bibliotecasLidas.set(uri, a);
  }
  return a;
}

/** O caminho de `uri` visto de `de`: `telas.dart` importado de `lib/main.dart` é `lib/telas.dart`. */
export function caminhoRelativo(de: string, uri: string): string {
  const partes = de.split('/').slice(0, -1);
  for (const p of uri.split('/')) {
    if (p === '..') partes.pop();
    else if (p !== '.') partes.push(p);
  }
  return partes.join('/');
}

/**
 * Os pacotes que o `pubspec.yaml` declara em `dependencies:`. É uma leitura
 * do pedaço de YAML que um projeto da vereda tem — uma chave por linha,
 * recuada —, e não um leitor de YAML.
 */
export function dependenciasDoPubspec(texto: string): Set<string> {
  const deps = new Set<string>();
  let dentro = false;
  for (const linha of texto.split('\n')) {
    if (/^\S/.test(linha)) { dentro = /^dependencies:\s*$/.test(linha.trimEnd()); continue; }
    const m = /^ {2}([a-z0-9_]+):/.exec(linha);
    if (dentro && m) deps.add(m[1]);
  }
  return deps;
}

/** Lê o principal e o que ele importa, sem repetir arquivo. */
export function lerPrograma(pasta: PastaDart, principal: string): { arvores: ArquivoDart[]; problemas: Problema[] } {
  const arvores: ArquivoDart[] = [];
  const problemas: Problema[] = [];
  const vistos = new Set<string>();
  /* Projeto do Flutter: o que não está no pubspec não se resolve, como no `flutter run`. */
  const pubspec = pasta['pubspec.yaml'];
  const deps = pubspec === undefined ? null : dependenciasDoPubspec(pubspec);
  const incluir = (uri: string) => {
    if (vistos.has(uri)) return;
    vistos.add(uri);
    arvores.push(lerBiblioteca(uri));
  };
  const posDoUri = (fonte: string, uri: string, desde: number) => {
    const simples = fonte.indexOf(`'${uri}'`, desde);
    return simples >= 0 ? simples : fonte.indexOf(`"${uri}"`, desde);
  };
  const ler = (nome: string, deOnde?: { arquivo: string; ini: number; fim: number }) => {
    if (vistos.has(nome)) return;
    vistos.add(nome);
    const fonte = pasta[nome];
    if (fonte === undefined) {
      if (deOnde) {
        problemas.push({ arquivo: deOnde.arquivo, ini: deOnde.ini, fim: deOnde.fim, mensagem: `Error when reading '${nome}': No such file or directory` });
      }
      return;
    }
    try {
      const a = lerArquivoDart(nome, fonte);
      arvores.push(a);
      for (const im of a.importacoes) {
        const ini = posDoUri(fonte, im.uri, im.ini);
        const fim = ini + im.uri.length + 2;
        if (im.uri.startsWith('dart:')) {
          if (im.uri in BIBLIOTECAS_DART) incluir(im.uri);
          continue;
        }
        if (im.uri.startsWith('package:')) {
          const pacote = pacoteDe(im.uri);
          if (deps && pacote && !deps.has(pacote)) {
            problemas.push({ arquivo: nome, ini, fim, mensagem: `Couldn't resolve the package '${pacote}' in '${im.uri}'.` });
          } else if (deps && im.uri in BIBLIOTECAS_DART) incluir(im.uri);
          continue;
        }
        ler(caminhoRelativo(nome, im.uri), { arquivo: nome, ini, fim });
      }
    } catch (e) {
      if (e instanceof ErroDeSintaxe) problemas.push({ arquivo: nome, ini: e.ini, fim: e.fim, mensagem: e.message });
      else if (e instanceof NaoSuportado) problemas.push({ arquivo: nome, ini: e.ini, fim: e.fim, mensagem: e.message, foraDoSimulador: true });
      else throw e;
    }
  };
  ler(principal);
  incluir('dart:core');
  return { arvores, problemas };
}

export function executarProgramaDart(pasta: PastaDart, principal: string, entrada: string[] = []): ResultadoDoDart {
  const lido = lerPrograma(pasta, principal);
  if (lido.problemas.length) {
    return { saida: '', erro: formatarProblemas(lido.problemas, pasta), problemas: lido.problemas, semFim: false, arvores: lido.arvores };
  }
  const analise = analisarDart(lido.arvores);
  if (analise.problemas.length) {
    const ordenados = ordenar(analise.problemas, lido.arvores);
    return { saida: '', erro: formatarProblemas(ordenados, pasta), problemas: ordenados, semFim: false, arvores: lido.arvores };
  }
  const r = executarDart(lido.arvores, {
    entrada, comoDouble: analise.comoDouble, conjuntosVazios: analise.conjuntosVazios,
    importados: analise.importados, prefixos: analise.prefixos,
  });
  return { saida: r.saida, erro: r.erro, problemas: [], semFim: r.semFim, arvores: lido.arvores };
}

/* Os erros na ordem dos arquivos e, dentro de cada um, na ordem do texto. */
export function ordenar(problemas: Problema[], arvores: ArquivoDart[]): Problema[] {
  const ordem = new Map(arvores.map((a, i) => [a.arquivo, i]));
  return [...problemas].sort((a, b) => (ordem.get(a.arquivo) ?? 0) - (ordem.get(b.arquivo) ?? 0) || a.ini - b.ini);
}

/**
 * Os erros como o `dart run` os escreve: o arquivo, a linha e a coluna, a
 * mensagem, a dica, a linha do código e a seta embaixo do que está errado.
 * O que é limite do simulador sai em português e marcado como tal — não é
 * erro do programa, e confundir os dois faria a pessoa procurar defeito onde
 * não há.
 */
export function formatarProblemas(problemas: Problema[], pasta: PastaDart): string {
  return problemas.map(p => {
    const fonte = pasta[p.arquivo] ?? '';
    const { linha, coluna } = linhaEColuna(fonte, p.ini);
    const textoDaLinha = fonte.split('\n')[linha - 1] ?? '';
    const largura = Math.max(1, Math.min(p.fim - p.ini, textoDaLinha.length - coluna + 1));
    const seta = `${' '.repeat(coluna - 1)}${'^'.repeat(largura)}`;
    const rotulo = p.foraDoSimulador ? 'Fora do simulador' : 'Error';
    const partes = [`${p.arquivo}:${linha}:${coluna}: ${rotulo}: ${p.mensagem}`];
    if (p.dica) partes.push(p.dica);
    partes.push(textoDaLinha, seta);
    return partes.join('\n');
  }).join('\n');
}

/** A primeira linha de cada erro — o que as travas comparam com o `dart` de verdade. */
export function linhasDeErro(texto: string | null): string[] {
  if (!texto) return [];
  return texto.split('\n').filter(l => /^\S+\.dart:\d+:\d+: Error: /.test(l));
}
