import { describe, it, expect, beforeAll } from 'vitest';
import { programaDaEtapa, type LinguagemDoSistema } from './buscaDoSistema';
import { DADOS_DO_SISTEMA, DADOS_DA_PASTA, REGISTRO_VAZIO, type ContextoDoSistema, type RegistroDoSistema } from './projetoDeSistema';
import { estadoInicialDoSistema, interpretarNoSistema, argumentosDaLinha, type EstadoDoTerminalDoSistema } from './terminalDoSistema';
import { BUSCA_EM_PYTHON, METAS_DA_MEDICAO, MEDIR, PYTHON_TEMPO, PYTHON_MEMORIA, medicaoInicial, medirPython, numerosDoTexto } from './medicaoDoSistema';
import { rodarFluxoPython, type PythonDoFluxo } from './fluxoDePython';
import { carregarPyodide } from './pyodideDeTeste';

/*
 * A lição de medição da CC-SI005: o lado compilado se mede no terminal do
 * simulador, como a pessoa mediria, e o Python no CPython do Pyodide, com o
 * busca.py que a lição entrega. Nenhuma tarefa abre feita, o caminho certo
 * fecha todas, e os atalhos — medir o executável de depuração, medir o tempo
 * com o tracemalloc ligado, escrever um número que ninguém mediu — não fecham.
 */

let py: PythonDoFluxo;
beforeAll(async () => { py = await carregarPyodide() as unknown as PythonDoFluxo; }, 300_000);

const LINGUAGENS: LinguagemDoSistema[] = ['cpp', 'go', 'rust'];

function pasta(l: LinguagemDoSistema): Record<string, string> {
  const dados = Object.fromEntries(DADOS_DA_PASTA.map(n => [n, DADOS_DO_SISTEMA[n]]));
  return { ...programaDaEtapa(l, 'vazamentos'), ...dados, 'busca.py': BUSCA_EM_PYTHON, 'MEDICAO.md': medicaoInicial(l) };
}

class Sessao {
  estado: EstadoDoTerminalDoSistema;
  registro: RegistroDoSistema = REGISTRO_VAZIO;
  ultima = '';
  constructor(public l: LinguagemDoSistema, public arquivos: Record<string, string>) { this.estado = estadoInicialDoSistema(l); }
  rodar(linha: string) {
    if (linha.startsWith('python ')) {
      const args = argumentosDaLinha(linha);
      const r = rodarFluxoPython(py, { argumentos: ['busca.py', ...args], arquivos: this.arquivos });
      this.ultima = r.saida + r.erro;
      this.registro = medirPython(this.registro, args, r.saida, r.codigo, this.arquivos['busca.py']);
      return;
    }
    const r = interpretarNoSistema(linha, this.arquivos, this.estado, this.registro);
    this.ultima = r.terminal.map(t => t.t).join('');
    this.estado = r.estado;
    this.registro = r.registro;
    if (r.arquivos) this.arquivos = r.arquivos;
  }
  get ctx(): ContextoDoSistema { return { linguagem: this.l, arquivos: this.arquivos, execucoes: null, registro: this.registro }; }
  feitas() { return METAS_DA_MEDICAO.filter(m => m.feita(this.ctx)).map(m => m.id); }
  faltam() { return METAS_DA_MEDICAO.filter(m => !m.feita(this.ctx)).map(m => `${m.id}: ${m.motivo?.(this.ctx)}`); }
}

const num = (re: RegExp, t: string) => Number(re.exec(t)![1].replace(/,/g, ''));

/** A tabela que a pessoa escreveria com o que o terminal mostrou. */
function tabela(s: Sessao, l: LinguagemDoSistema): string {
  const t = s.registro.medidas!;
  const a = t.tempos.slice(-1)[0];
  const m = t.memorias.slice(-1)[0];
  const pa = t.temposDoPython.slice(-1)[0];
  const pm = t.memoriasDoPython.slice(-1)[0];
  const vezes = (pa.consultasUs / a.consultasUs).toFixed(1).replace('.', ',');
  return medicaoInicial(l)
    .replace('| Carregar as fichas (µs) | | |', `| Carregar as fichas (µs) | ${a.cargaUs} | ${pa.cargaUs} |`)
    .replace('| Procurar os nomes (µs) | | |', `| Procurar os nomes (µs) | ${a.consultasUs} | ${pa.consultasUs} |`)
    .replace('| Memória (KiB) | | |', `| Memória (KiB) | ${Math.round(m.bytes / 1024)} | ${pm.bytes / 1024} |`)
    .replace('Conclusão:\n', `Conclusão: a busca em Python procura ${vezes} vezes mais devagar.\n`);
}

describe.each(LINGUAGENS)('a medição em %s', l => {
  it('nada abre feito', () => {
    expect(new Sessao(l, pasta(l)).feitas()).toEqual([]);
  });

  it('o caminho certo fecha tudo', () => {
    const s = new Sessao(l, pasta(l));
    s.rodar(MEDIR[l].compilar);
    s.rodar(MEDIR[l].tempo);
    s.rodar(MEDIR[l].memoria);
    s.rodar(PYTHON_TEMPO);
    s.rodar(PYTHON_MEMORIA);
    expect(s.feitas()).toEqual(['tempo-otimizado', 'memoria', 'python']);
    s.arquivos = { ...s.arquivos, 'MEDICAO.md': tabela(s, l) };
    expect(s.faltam()).toEqual([]);
  }, 180_000);

  it('o número que ninguém mediu não fecha a tabela', () => {
    const s = new Sessao(l, pasta(l));
    for (const c of [MEDIR[l].compilar, MEDIR[l].tempo, MEDIR[l].memoria, PYTHON_TEMPO, PYTHON_MEMORIA]) s.rodar(c);
    const certa = tabela(s, l);
    const a = s.registro.medidas!.tempos.slice(-1)[0].consultasUs;
    s.arquivos = { ...s.arquivos, 'MEDICAO.md': certa.replace(`| ${a} |`, `| ${a + 37} |`) };
    expect(s.faltam().join('\n')).toMatch(/não cita o tempo das consultas/);
  }, 180_000);
});

describe('os atalhos', () => {
  it('o executável de depuração não vale pelo otimizado', () => {
    for (const [l, compilar, rodar] of [['cpp', 'g++ -Wall -g -o busca busca.cpp', './busca'], ['rust', 'cargo build', './target/debug/busca']] as const) {
      const s = new Sessao(l, pasta(l));
      s.rodar(compilar);
      s.rodar(`${rodar} --arquivo fichas.csv --consultas nomes.txt`);
      expect(s.faltam()[0], l).toMatch(/depuração/);
    }
  }, 120_000);

  it('o tempo debaixo do Valgrind não é anotado', () => {
    const s = new Sessao('cpp', pasta('cpp'));
    s.rodar(MEDIR.cpp.compilar);
    s.rodar(MEDIR.cpp.memoria);
    expect(s.registro.medidas?.tempos ?? []).toEqual([]);
    expect(s.feitas()).toEqual(['memoria']);
  }, 120_000);

  it('o tracemalloc deixa o Python mais lento, e a medida de tempo é sem ele', () => {
    const s = new Sessao('go', pasta('go'));
    s.rodar(PYTHON_MEMORIA);
    expect(s.registro.medidas?.temposDoPython ?? []).toEqual([]);
    expect(s.ultima).toMatch(/^pico de memória: \d+ KiB$/m);
    /* A carga é onde se pede memória a cada ficha, e é onde o tracemalloc pesa. */
    const comTrace = num(/em (\d+) µs/, s.ultima.split('\n').find(x => x.includes('fichas carregadas'))!);
    s.rodar(PYTHON_TEMPO);
    expect(s.ultima).not.toMatch(/pico de memória/);
    const semTrace = s.registro.medidas!.temposDoPython[0].cargaUs;
    expect(comTrace).toBeGreaterThan(semTrace * 2);
  }, 120_000);

  it('mudar o código depois de medir pede medir de novo', () => {
    const s = new Sessao('go', pasta('go'));
    s.rodar(MEDIR.go.compilar);
    s.rodar(MEDIR.go.tempo);
    expect(s.feitas()).toContain('tempo-otimizado');
    s.arquivos = { ...s.arquivos, 'main.go': `${s.arquivos['main.go']}\n// mexi\n` };
    expect(s.faltam()[0]).toMatch(/mudou/);
  }, 60_000);

  it('o gêmeo em Python cumpre o contrato da busca', () => {
    const s = new Sessao('cpp', pasta('cpp'));
    s.rodar(PYTHON_TEMPO);
    const sim = new Sessao('cpp', pasta('cpp'));
    sim.rodar(MEDIR.cpp.compilar);
    sim.rodar(MEDIR.cpp.tempo);
    const so = (t: string) => t.split('\n').filter(x => /nomes encontrados|fichas carregadas/.test(x)).map(x => x.replace(/\d+ µs/, 'N µs'));
    expect(so(s.ultima)).toEqual(so(sim.ultima));
  }, 120_000);
});

describe('os números do texto', () => {
  it('lê o ponto de milhar e a vírgula decimal', () => {
    expect(numerosDoTexto('| 1.234 | 2,5 | 312 |')).toEqual([1234, 2.5, 312]);
  });
});
