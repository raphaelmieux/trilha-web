import type { LinguagemDoSistema } from './buscaDoSistema';
import {
  comMedida, lerCarga, lerConsultas, LEITURAS, MEDIDAS_VAZIAS,
  type ContextoDoSistema, type MedidaDeMemoria, type MedidaDeTempo, type MetaDoSistema, type RegistroDoSistema,
} from './projetoDeSistema';

/**
 * A lição de medição da CC-SI005: o requisito 5 pede uma tabela de tempo e
 * de memória contra uma versão em Python, e a versão em Python é a de
 * verdade — o CPython do Pyodide, com `time.perf_counter` e `tracemalloc`.
 *
 * ── O gêmeo em Python chega pronto ───────────────────────────────────────
 * O programa da pessoa já está escrito; o que a lição mede é a comparação, e
 * não a tradução. `busca.py` faz o mesmo contrato com a mesma tabela de
 * dispersão, só de leitura, como o clube o teria guardado.
 *
 * ── O tempo sem o tracemalloc ────────────────────────────────────────────
 * O `tracemalloc` acompanha cada pedido de memória e deixa o Python cerca de
 * doze vezes mais lento. Medir o tempo com ele ligado poria na tabela um
 * Python mais lento do que ele é, que é a comparação desonesta que o
 * requisito existe para não aceitar. Por isso ele só liga com `--memoria`, e
 * as duas medidas são duas execuções — a mesma regra do lado compilado, onde
 * o tempo vem de uma execução sem o Valgrind e a memória vem do DHAT.
 *
 * ── O executável otimizado ───────────────────────────────────────────────
 * Comparar o executável de depuração com o Python é comparar com uma mão
 * amarrada: o `-O2` e o `--release` são o que se usa de verdade. O Go
 * otimiza sempre. A tarefa recusa a medida do executável de depuração, e diz
 * por quê.
 *
 * ── A tabela cita o que se mediu ─────────────────────────────────────────
 * O tempo do Python varia de uma execução para a outra, como varia no
 * computador do clube: a tabela vale se citar alguma das últimas medidas
 * guardadas, e não a mais recente. Número que nenhuma execução deu é número
 * que ninguém mediu.
 */

/** O gêmeo em Python: o mesmo contrato e a mesma tabela de dispersão. */
export const BUSCA_EM_PYTHON = `import argparse
import sys
import time
import tracemalloc


class Tabela:
    """A tabela de dispersão: cada balde guarda as posições das fichas cujo nome cai nele."""

    def __init__(self, n):
        self.baldes = [[] for _ in range(n)]
        self.fichas = []

    def inserir(self, ficha):
        b = dispersao(ficha[1]) % len(self.baldes)
        self.baldes[b].append(len(self.fichas))
        self.fichas.append(ficha)

    def buscar(self, nome):
        balde = self.baldes[dispersao(nome) % len(self.baldes)]
        return [self.fichas[p] for p in balde if self.fichas[p][1] == nome]


def dispersao(texto):
    h = 5381
    for b in texto.encode():
        h = ((h * 33) ^ b) & 0xFFFFFFFF
    return h


def main():
    p = argparse.ArgumentParser(prog="busca")
    p.add_argument("--arquivo", required=True)
    p.add_argument("--nome")
    p.add_argument("--consultas")
    # O tracemalloc deixa o Python bem mais lento: só liga quando a medida é a memória.
    p.add_argument("--memoria", action="store_true")
    a = p.parse_args()
    if a.memoria:
        tracemalloc.start()
    try:
        f = open(a.arquivo, encoding="utf-8")
    except OSError:
        print(f"busca: não consegui abrir {a.arquivo}", file=sys.stderr)
        sys.exit(1)
    inicio = time.perf_counter()
    tabela = Tabela(1024)
    ignoradas = 0
    with f:
        next(f, None)
        for linha in f:
            partes = linha.rstrip("\\n").split(";")
            if len(partes) != 4:
                ignoradas += 1
                continue
            try:
                tabela.inserir((int(partes[0]), partes[1], partes[2], int(partes[3])))
            except ValueError:
                ignoradas += 1
    print(f"{len(tabela.fichas)} fichas carregadas em {round((time.perf_counter() - inicio) * 1e6)} µs")
    if ignoradas:
        print(f"busca: {ignoradas} linhas ignoradas", file=sys.stderr)
    if a.nome:
        achadas = tabela.buscar(a.nome)
        if not achadas:
            print(f"nenhuma ficha com o nome {a.nome}")
        for x in achadas:
            print(f"{x[0]} | {x[1]} | {x[2]} | {x[3]} anos")
    elif a.consultas:
        try:
            lista = open(a.consultas, encoding="utf-8")
        except OSError:
            print(f"busca: não consegui abrir {a.consultas}", file=sys.stderr)
            sys.exit(1)
        with lista:
            inicio = time.perf_counter()
            total = achados = 0
            for nome in lista:
                nome = nome.rstrip("\\n")
                if not nome:
                    continue
                total += 1
                if tabela.buscar(nome):
                    achados += 1
        print(f"{achados} de {total} nomes encontrados em {round((time.perf_counter() - inicio) * 1e6)} µs")
    if a.memoria:
        _, pico = tracemalloc.get_traced_memory()
        print(f"pico de memória: {pico // 1024} KiB")


main()
`;

/** O esqueleto da tabela: as linhas e as colunas, sem número nenhum. */
export function medicaoInicial(l: LinguagemDoSistema): string {
  const n = LEITURAS[l].nome;
  return `# Medição

A busca em ${n} e a mesma busca em Python, com fichas.csv e nomes.txt.

| Medida | ${n} | Python |
|---|---|---|
| Carregar as fichas (µs) | | |
| Procurar os nomes (µs) | | |
| Memória (KiB) | | |

Conclusão:
`;
}

/** Os comandos da lição, como se digitam. */
export const MEDIR: Record<LinguagemDoSistema, { compilar: string; tempo: string; memoria: string }> = {
  cpp: { compilar: 'g++ -Wall -g -O2 -o busca busca.cpp', tempo: './busca --arquivo fichas.csv --consultas nomes.txt', memoria: 'valgrind --tool=dhat ./busca --arquivo fichas.csv --consultas nomes.txt' },
  go: { compilar: 'go build', tempo: './busca --arquivo fichas.csv --consultas nomes.txt', memoria: './busca --arquivo fichas.csv --consultas nomes.txt' },
  rust: { compilar: 'cargo build --release', tempo: './target/release/busca --arquivo fichas.csv --consultas nomes.txt', memoria: 'valgrind --tool=dhat ./target/release/busca --arquivo fichas.csv --consultas nomes.txt' },
};
export const PYTHON_TEMPO = 'python busca.py --arquivo fichas.csv --consultas nomes.txt';
export const PYTHON_MEMORIA = 'python busca.py --arquivo fichas.csv --consultas nomes.txt --memoria';

/* ── O que o Python escreveu ── */

/** Anota o que a execução do gêmeo em Python deixou: o tempo sem `--memoria`, o pico com. */
export function medirPython(r: RegistroDoSistema, args: string[], saida: string, codigo: number, fonte: string): RegistroDoSistema {
  if (codigo !== 0) return r;
  const fontes = { 'busca.py': fonte };
  const carga = lerCarga(saida);
  const consultas = lerConsultas(saida);
  if (!carga || !consultas) return r;
  const comMemoria = args.includes('--memoria');
  const semFlag = args.filter(a => a !== '--memoria');
  if (!comMemoria) return comMedida(r, 'temposDoPython', { args: semFlag, cargaUs: carga.us, consultasUs: consultas.us, fontes, otimizado: true });
  const m = /^pico de memória: (\d+) KiB$/m.exec(saida);
  return m ? comMedida(r, 'memoriasDoPython', { args: semFlag, bytes: Number(m[1]) * 1024, fontes }) : r;
}

/* ── As tarefas ── */

const valor = (args: string[], opcao: string) => { const i = args.indexOf(opcao); return i >= 0 ? args[i + 1] : undefined; };
/** A entrada da tabela: as fichas do clube e a lista dele, a mesma nos dois lados. */
const mesmaEntrada = (args: string[]) => valor(args, '--arquivo') === 'fichas.csv' && valor(args, '--consultas') === 'nomes.txt';
const iguais = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);
const fontesDe = (ctx: ContextoDoSistema) => Object.fromEntries(Object.entries(ctx.arquivos).filter(([n]) => /\.(cpp|h|hpp|go|rs|toml|mod)$/.test(n)));

const medidas = (ctx: ContextoDoSistema) => ctx.registro.medidas ?? MEDIDAS_VAZIAS;
/** As medidas que valem: do programa de agora, com a entrada da tabela. */
function temposQueValem(ctx: ContextoDoSistema): MedidaDeTempo[] {
  const f = fontesDe(ctx);
  return medidas(ctx).tempos.filter(m => iguais(m.fontes, f) && mesmaEntrada(m.args) && m.otimizado);
}
function memoriasQueValem(ctx: ContextoDoSistema): MedidaDeMemoria[] {
  const f = fontesDe(ctx);
  return medidas(ctx).memorias.filter(m => iguais(m.fontes, f) && mesmaEntrada(m.args));
}
const doPython = <T extends { args: string[] }>(xs: T[]) => xs.filter(m => mesmaEntrada(m.args));

function motivoDoTempo(ctx: ContextoDoSistema): string | undefined {
  const l = ctx.linguagem;
  if (temposQueValem(ctx).length) return undefined;
  const f = fontesDe(ctx);
  const todas = medidas(ctx).tempos;
  if (todas.some(m => iguais(m.fontes, f) && mesmaEntrada(m.args))) {
    return `O tempo medido é o do executável de depuração, sem otimização: compile com ${MEDIR[l].compilar} e rode de novo.`;
  }
  if (todas.some(m => mesmaEntrada(m.args))) return 'O código mudou depois da medida: compile e meça de novo.';
  if (todas.length) return 'A medida foi com outros arquivos: a tabela compara fichas.csv e nomes.txt nos dois lados.';
  return `Compile com ${MEDIR[l].compilar} e rode ${MEDIR[l].tempo}.`;
}

function motivoDaMemoria(ctx: ContextoDoSistema): string | undefined {
  if (memoriasQueValem(ctx).length) return undefined;
  if (medidas(ctx).memorias.length) return 'A medida de memória é de outro código ou de outros arquivos: meça de novo.';
  return ctx.linguagem === 'go'
    ? `Rode ${MEDIR.go.memoria}: a última linha diz a memória em uso.`
    : `Rode ${MEDIR[ctx.linguagem].memoria} e leia o "At t-gmax", que é o pico.`;
}

function motivoDoPython(ctx: ContextoDoSistema): string | undefined {
  if (!doPython(medidas(ctx).temposDoPython).length) return `Rode ${PYTHON_TEMPO}.`;
  if (!doPython(medidas(ctx).memoriasDoPython).length) return `Rode ${PYTHON_MEMORIA}: com o tracemalloc ligado, a última linha diz o pico.`;
  return undefined;
}

/** Os números escritos num texto, com o ponto de milhar e o espaço tirados: "1.234" e "1 234" são 1234. */
export function numerosDoTexto(t: string): number[] {
  return [...t.matchAll(/\d{1,3}(?:[.\u00a0\u202f ]\d{3})+(?!\d)|\d+(?:,\d+)?/g)].map(m => Number(m[0].replace(/[.\u00a0\u202f ]/g, '').replace(',', '.')));
}

const linhasDaTabela = (t: string) => t.split('\n').filter(l => (l.match(/\|/g) ?? []).length >= 3 && !/^\s*\|?\s*-+\s*\|/.test(l));

function motivoDaTabela(ctx: ContextoDoSistema): string | undefined {
  const t = ctx.arquivos['MEDICAO.md'];
  if (!t) return 'Crie o arquivo MEDICAO.md na pasta.';
  const tempos = temposQueValem(ctx);
  const mems = memoriasQueValem(ctx);
  const pyT = doPython(medidas(ctx).temposDoPython);
  const pyM = doPython(medidas(ctx).memoriasDoPython);
  if (!tempos.length || !mems.length || !pyT.length || !pyM.length) return 'Meça os dois lados antes: a tabela cita o que se mediu.';
  const linhas = linhasDaTabela(t);
  if (linhas.length < 3) return 'O MEDICAO.md não tem a tabela: uma linha por medida, uma coluna por linguagem.';
  const nome = LEITURAS[ctx.linguagem].nome;
  if (!t.includes('Python') || !t.includes(nome)) return `A tabela não diz qual coluna é ${nome} e qual é Python.`;
  const naTabela = new Set(numerosDoTexto(linhas.join('\n')));
  const cita = (xs: number[]) => xs.some(x => naTabela.has(x));
  if (!cita(tempos.map(m => m.consultasUs))) return `A tabela não cita o tempo das consultas em ${nome} que o terminal mostrou.`;
  if (!cita(pyT.map(m => m.consultasUs))) return 'A tabela não cita o tempo das consultas em Python que o terminal mostrou.';
  const kib = (b: number) => [Math.round(b / 1024), Math.floor(b / 1024), b];
  if (!cita(mems.flatMap(m => kib(m.bytes)))) return `A tabela não cita a memória de ${nome} que a ferramenta mediu, em KiB.`;
  if (!cita(pyM.flatMap(m => kib(m.bytes)))) return 'A tabela não cita o pico de memória do Python que o tracemalloc mediu.';
  return motivoDaConclusao(t, tempos, pyT);
}

/** A conclusão diz quantas vezes um é mais rápido que o outro, e a conta confere com as medidas. */
function motivoDaConclusao(t: string, tempos: MedidaDeTempo[], pyT: MedidaDeTempo[]): string | undefined {
  const razoes = tempos.flatMap(a => pyT.map(b => Math.max(a.consultasUs, b.consultasUs) / Math.max(1, Math.min(a.consultasUs, b.consultasUs))));
  const ditas = [...t.matchAll(/(\d+(?:,\d+)?)\s*(?:vezes|x\b)/gi)].map(m => Number(m[1].replace(',', '.')));
  if (!ditas.length) return 'Escreva a conclusão: quantas vezes um procura mais depressa que o outro.';
  if (!ditas.some(d => razoes.some(r => Math.abs(d - r) / r <= 0.25))) {
    const r = razoes[razoes.length - 1];
    return `A conclusão diz ${ditas[0].toString().replace('.', ',')} vezes, e as medidas dão perto de ${r.toFixed(1).replace('.', ',')}.`;
  }
  return undefined;
}

export const METAS_DA_MEDICAO: MetaDoSistema[] = [
  {
    id: 'tempo-otimizado',
    titulo: 'Medir o tempo do executável otimizado',
    cenarios: [],
    passos: {
      cpp: [`Compile com otimização: ${MEDIR.cpp.compilar}. O -O2 é o que se usa de verdade; o -g serve para achar defeito.`, `Rode ${MEDIR.cpp.tempo}. As duas linhas com µs são os tempos.`],
      go: [`Compile: ${MEDIR.go.compilar}. O Go otimiza sempre.`, `Rode ${MEDIR.go.tempo}. As duas linhas com µs são os tempos.`],
      rust: [`Compile com otimização: ${MEDIR.rust.compilar}. O executável otimizado fica em target/release.`, `Rode ${MEDIR.rust.tempo}. As duas linhas com µs são os tempos.`],
    },
    feita: ctx => !motivoDoTempo(ctx),
    motivo: motivoDoTempo,
  },
  {
    id: 'memoria',
    titulo: 'Medir a memória com a ferramenta',
    cenarios: [],
    passos: {
      cpp: [`Rode ${MEDIR.cpp.memoria}. O DHAT conta cada pedido de memória; o "At t-gmax" é o pico, o máximo que o programa teve ao mesmo tempo.`, 'O tempo não se mede aqui: debaixo do Valgrind o programa fica dezenas de vezes mais lento.'],
      go: ['A última linha do programa já diz a memória em uso, lida do runtime.ReadMemStats.', `Rode ${MEDIR.go.memoria} se ainda não rodou.`],
      rust: [`Rode ${MEDIR.rust.memoria}. O DHAT conta cada pedido de memória; o "At t-gmax" é o pico, o máximo que o programa teve ao mesmo tempo.`, 'O tempo não se mede aqui: debaixo do Valgrind o programa fica dezenas de vezes mais lento.'],
    },
    feita: ctx => !motivoDaMemoria(ctx),
    motivo: motivoDaMemoria,
  },
  {
    id: 'python',
    titulo: 'Medir a versão em Python, tempo e memória',
    cenarios: [],
    passos: Object.fromEntries((['cpp', 'go', 'rust'] as const).map(l => [l, [
      'O busca.py é a mesma busca, com a mesma tabela, escrita em Python.',
      `Rode ${PYTHON_TEMPO}. São os tempos, com o relógio do Python (time.perf_counter).`,
      `Rode ${PYTHON_MEMORIA}. O tracemalloc acompanha cada pedido de memória e deixa o Python mais lento: por isso a memória é uma execução à parte.`,
    ]])) as MetaDoSistema['passos'],
    feita: ctx => !motivoDoPython(ctx),
    motivo: motivoDoPython,
  },
  {
    id: 'tabela',
    titulo: 'A tabela no MEDICAO.md, com os números medidos e a conclusão',
    cenarios: [],
    passos: Object.fromEntries((['cpp', 'go', 'rust'] as const).map(l => [l, [
      'Preencha a tabela do MEDICAO.md com os números que o terminal mostrou: os dois tempos e a memória, dos dois lados.',
      `A memória de ${LEITURAS[l].nome} em KiB: ${l === 'go' ? 'a última linha já diz em KiB' : 'divida o "At t-gmax" por 1024'}.`,
      'Na conclusão, diga quantas vezes um procura mais depressa que o outro: divida o tempo maior pelo menor.',
      'O Python muda um pouco a cada execução: vale qualquer uma das últimas medidas, desde que seja medida.',
    ]])) as MetaDoSistema['passos'],
    feita: ctx => !motivoDaTabela(ctx),
    motivo: motivoDaTabela,
  },
];
