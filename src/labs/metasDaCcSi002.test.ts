import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_SI002, ESPIA, achados7, resultado8, saida3, type LicaoDaCcSi002 } from './metasDaCcSi002';
import type { ContextoDoC } from './metasDaCcSi001';
import { estadoInicialC, type EstadoDoC, type ExecucaoDoC } from './terminalDoC';
import { interpretarCpp } from './terminalDoCpp';
import * as R from './referenciasDaCcSi002';
import { MODELO_INTELIGENTES, MODELO_SOBRECARGA } from './modelosDaCcSi002';
import type { PastaCpp } from './cppSimulado';

/*
  As tarefas da CC-SI002, conferidas como a pessoa as faria: pelo terminal.

  Nenhuma abre verde, e a solução de referência fecha todas — levada pelos
  comandos que o passo a passo manda digitar. E cada atalho que daria a
  saída certa pelo jeito do C tem a sua trava: a troca por ponteiro, a
  struct com construtor e campos abertos, o vetor de tamanho chutado, o
  modelo ao lado das cópias, o delete escrito antes do return, o tempo
  escrito à mão.
*/

class Sessao {
  arquivos: PastaCpp;
  estado: EstadoDoC = estadoInicialC();
  execucoes: ExecucaoDoC[] = [];
  constructor(public licao: LicaoDaCcSi002, public entrada = LICOES_DA_CC_SI002[licao].entrada ?? '') {
    this.arquivos = { ...LICOES_DA_CC_SI002[licao].arquivos };
  }
  digitar(linha: string): string {
    const limiteDePassos = LICOES_DA_CC_SI002[this.licao].limiteDePassos;
    const r = interpretarCpp(linha, { arquivos: this.arquivos, estado: this.estado, entrada: this.entrada, ...(limiteDePassos ? { limiteDePassos } : {}) });
    this.estado = r.estado;
    if (r.execucao) this.execucoes.push(r.execucao);
    return r.terminal.map(t => t.t).join('');
  }
  escrever(nome: string, texto: string) { this.arquivos = { ...this.arquivos, [nome]: texto }; }
  get ctx(): ContextoDoC { return { arquivos: this.arquivos, execucoes: this.execucoes }; }
  feitas() { return Object.fromEntries(LICOES_DA_CC_SI002[this.licao].metas.map(m => [m.id, m.feita(this.ctx)])); }
  motivo(id: string) { return LICOES_DA_CC_SI002[this.licao].metas.find(m => m.id === id)!.motivo?.(this.ctx); }
}

const GPP = 'g++ -Wall -g -o clube main.cpp';
const todas = (s: Sessao) => Object.values(s.feitas()).every(Boolean);

describe('as lições da CC-SI002 abrem com tudo por fazer', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI002) as LicaoDaCcSi002[]) {
    it(licao, () => {
      const s = new Sessao(licao);
      const verdes = LICOES_DA_CC_SI002[licao].metas.filter(m => m.feita(s.ctx)).map(m => m.id);
      expect(verdes).toEqual([]);
      for (const m of LICOES_DA_CC_SI002[licao].metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
    }, 30000);
  }
});

describe('o terminal do g++', () => {
  it('roda o executável que foi compilado, e não o código do editor', () => {
    const s = new Sessao('compilar');
    s.escrever('main.cpp', R.REFERENCIA_COMPILAR);
    expect(s.digitar(GPP)).toBe('');
    expect(s.digitar('./clube')).toBe('Falcao: 12  Onca: 30\nFalcao: 30  Onca: 12\nLobo Guara: 10 letras\n');
    s.escrever('main.cpp', R.REFERENCIA_COMPILAR.replace('" letras"', '" letrinhas"'));
    expect(s.digitar('./clube')).toContain('10 letras');
    s.digitar(GPP);
    expect(s.digitar('./clube')).toContain('10 letrinhas');
  });

  it('fala como o g++: o cc1plus diz que o arquivo não existe, e o gcc é recusado', () => {
    const s = new Sessao('compilar');
    expect(s.digitar('g++ -Wall -g -o clube nada.cpp')).toBe('cc1plus: fatal error: nada.cpp: No such file or directory\ncompilation terminated.\n');
    expect(s.digitar('g++ -Wall -g -o clube')).toBe('g++: fatal error: no input files\ncompilation terminated.\n');
    expect(s.digitar('g++ -Wall -g main.cpp -o')).toBe('g++: error: missing filename after ‘-o’\n');
    expect(s.digitar('g++ -o clube main.cpp')).toMatch(/^\[simulador\] Escreva -Wall e -g na linha do g\+\+/);
    expect(s.digitar('gcc -Wall -g -o clube main.cpp')).toMatch(/^\[simulador\] Este terminal tem o g\+\+/);
  });

  it('desiste do programa que demora demais, e diz por quê', () => {
    const s = new Sessao('desempenho', '10000 3\n');
    s.digitar(GPP);
    expect(s.digitar('./clube')).toContain('ou que demora demais');
    expect(s.feitas().lento).toBe(true);
  }, 30000);
});

describe('as contas das tarefas', () => {
  it('conferem com o que a referência escreve', () => {
    expect(saida3('Ana Falcao\nBia Onca\nCaio Falcao\nDavi Lobo\n')).toEqual(['4 inscritos', 'Falcao: 2', 'Lobo: 1', 'Onca: 1']);
    expect(achados7(600, 300)).toBeGreaterThan(50);
    expect(resultado8(500, 7)).toEqual(['Pulseiras diferentes: 212', 'Mais vezes: 213 (8 passagens)']);
  });
});

describe('a referência fecha cada lição pelo terminal', () => {
  it('do C ao C++', () => {
    const s = new Sessao('compilar');
    expect(s.digitar(GPP)).toContain('‘cout’ was not declared in this scope');
    s.escrever('main.cpp', R.REFERENCIA_COMPILAR);
    expect(s.digitar(GPP)).toBe('');
    expect(s.feitas()).toEqual({ recusou: true, limpo: true, troca: true, nome: true });
  });

  it('classes', () => {
    const s = new Sessao('classe');
    s.escrever('main.cpp', R.REFERENCIA_CLASSE);
    expect(todas(s)).toBe(true);
  });

  it('contêineres', () => {
    const s = new Sessao('conteineres');
    s.escrever('main.cpp', R.REFERENCIA_CONTEINERES);
    expect(todas(s)).toBe(true);
  });

  it('modelos, com a recusa vista e desfeita', () => {
    const s = new Sessao('modelos');
    s.escrever('main.cpp', R.REFERENCIA_MODELOS.replace('int main() {', 'struct Unidade { std::string nome; };\n\nint main() {\n    std::vector<Unidade> us = {{"Falcao"}, {"Onca"}};\n    maior(us);'));
    expect(s.digitar(GPP)).toMatch(/In instantiation of ‘T maior\(const std::vector<T>&\) \[with T = Unidade\]’/);
    s.escrever('main.cpp', R.REFERENCIA_MODELOS);
    expect(todas(s)).toBe(true);
  });

  it('ponteiros inteligentes, com o vazamento visto antes', () => {
    const s = new Sessao('inteligentes');
    s.digitar(GPP);
    expect(s.digitar('valgrind --leak-check=full ./clube')).toContain('definitely lost');
    s.escrever('main.cpp', R.REFERENCIA_INTELIGENTES);
    expect(todas(s)).toBe(true);
  });

  it('sobrecarga', () => {
    const s = new Sessao('sobrecarga');
    s.escrever('main.cpp', R.REFERENCIA_SOBRECARGA);
    expect(todas(s)).toBe(true);
  });

  it('medir o tempo', () => {
    const s = new Sessao('tempo');
    s.escrever('main.cpp', R.REFERENCIA_TEMPO);
    s.digitar(GPP);
    const saida = s.digitar('./clube');
    const [lista, conjunto] = [...saida.matchAll(/em (\d+) us/g)].map(m => m[1]);
    expect(Number(conjunto)).toBeLessThan(Number(lista));
    expect(s.feitas()).toEqual({ mediu: true, conjunto: true, justificou: false });
    s.escrever('medicao.txt', `Na lista: ${lista} us\nNo conjunto: ${conjunto} us\n\nPor que um é mais rápido que o outro:\nNa lista, cada consulta compara o número com os inscritos um por um, até achar ou até o fim. O conjunto guarda em ordem, numa árvore, e cada consulta faz só umas dez comparações.\n`);
    expect(todas(s)).toBe(true);
  }, 30000);

  it('um programa de desempenho', () => {
    const s = new Sessao('desempenho', '10000 3\n');
    s.digitar(GPP);
    s.digitar('./clube');
    s.escrever('main.cpp', R.REFERENCIA_DESEMPENHO);
    s.digitar(GPP);
    const tempo = /Tempo: (\d+) us/.exec(s.digitar('./clube'))![1];
    expect(Number(tempo)).toBeLessThan(10000);
    s.escrever('desempenho.txt', `Tempo com 10000 3: ${tempo} us\n\nO que mudei para chegar lá:\nA versão antiga percorria a lista inteira para cada passagem, uma volta dentro da outra. Agora cada passagem entra num map numa volta só, e o map já guarda as pulseiras em ordem.\n`);
    expect(todas(s)).toBe(true);
  }, 60000);
});

describe('o jeito do C não fecha a lição do C++', () => {
  it('a troca por ponteiro troca, e não é por referência', () => {
    const s = new Sessao('compilar');
    s.escrever('main.cpp', R.REFERENCIA_COMPILAR.replace('void trocar(int& a, int& b) {\n    int t = a;\n    a = b;\n    b = t;', 'void trocar(int* a, int* b) {\n    int t = *a;\n    *a = *b;\n    *b = t;').replace('trocar(falcao, onca)', 'trocar(&falcao, &onca)'));
    expect(s.feitas().nome).toBe(true);
    expect(s.feitas().troca).toBe(false);
    expect(s.motivo('troca')).toMatch(/referências/);
  });

  it('o cin >> nome corta o nome no espaço', () => {
    const s = new Sessao('compilar');
    s.escrever('main.cpp', R.REFERENCIA_COMPILAR.replace('std::getline(std::cin >> std::ws, nome);', 'std::cin >> nome;'));
    expect(s.feitas()).toMatchObject({ troca: true, nome: false });
    expect(s.motivo('nome')).toMatch(/"Tico e Teco: 11 letras" e saiu "Tico: 4 letras"/);
  });

  it('a struct com construtor e campos abertos não protege nada', () => {
    const s = new Sessao('classe');
    const aberta = R.REFERENCIA_CLASSE.replace('class Unidade {\n    std::string nome;\n    int membros;\npublic:', 'class Unidade {\npublic:\n    std::string nome;\n    int membros;');
    s.escrever('main.cpp', aberta);
    expect(s.feitas()).toEqual({ construtor: true, metodos: true, privado: false, destrutor: true });
    expect(s.ctx.arquivos['main.cpp']).not.toContain(ESPIA);
  });

  it('o vetor de tamanho chutado não vale, mesmo contando certo', () => {
    const s = new Sessao('conteineres');
    s.escrever('main.cpp', R.REFERENCIA_CONTEINERES.replace('std::vector<std::string> nomes;', 'std::string nomes[100];\n    int total = 0;').replace('nomes.push_back(nome);', 'nomes[total++] = nome;').replace('nomes.size()', 'total'));
    expect(s.feitas()).toEqual({ vetor: false, mapa: true });
  });

  it('o modelo escrito ao lado das cópias não basta', () => {
    const s = new Sessao('modelos');
    const ambos = R.REFERENCIA_MODELOS.replace('int main() {', 'int maiorIdade(const std::vector<int>& v) { return maior(v); }\n\nint main() {');
    s.escrever('main.cpp', ambos);
    expect(s.feitas().modelo).toBe(false);
    expect(s.motivo('modelo')).toMatch(/três cópias/);
  });

  it('o delete escrito antes do return devolve tudo e não é ponteiro inteligente', () => {
    const s = new Sessao('inteligentes');
    s.escrever('main.cpp', MODELO_INTELIGENTES.replace('            return 1;', '            for (Ficha* f : fichas) delete f;\n            return 1;'));
    expect(s.feitas().inteligente).toBe(false);
    expect(s.motivo('inteligente')).toMatch(/new ou delete/);
  });

  it('o + que não passa os segundos, e o << sem o zero', () => {
    const s = new Sessao('sobrecarga');
    s.escrever('main.cpp', R.REFERENCIA_SOBRECARGA.replace('return Tempo{a.min + b.min + s / 60, s % 60};', 'return Tempo{a.min + b.min, s};'));
    expect(s.feitas().mais).toBe(false);
    s.escrever('main.cpp', R.REFERENCIA_SOBRECARGA.replace(' << (t.seg < 10 ? "0" : "")', ''));
    expect(s.feitas()).toEqual({ mais: true, menor: true, saida: false });
    s.escrever('main.cpp', MODELO_SOBRECARGA);
    expect(s.feitas()).toEqual({ mais: false, menor: false, saida: false });
  });

  it('o tempo escrito à mão não é medição', () => {
    const s = new Sessao('tempo');
    const amao = R.REFERENCIA_TEMPO.replace('duration_cast<microseconds>(t1 - t0).count()', '900').replace('duration_cast<microseconds>(t2 - t1).count()', '100');
    s.escrever('main.cpp', amao);
    expect(s.feitas().mediu).toBe(false);
  }, 30000);

  it('o programa rápido com o tempo escrito à mão não é medido', () => {
    const s = new Sessao('desempenho');
    s.escrever('main.cpp', R.REFERENCIA_DESEMPENHO.replace('duration_cast<microseconds>(fim - inicio).count()', '500'));
    expect(s.feitas().rapido).toBe(false);
  }, 30000);
});
