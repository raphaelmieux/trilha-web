import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_SI001, type LicaoDaCcSi001, type ContextoDoC } from './metasDaCcSi001';
import { interpretarC, estadoInicialC, type EstadoDoC, type ExecucaoDoC } from './terminalDoC';
import * as R from './referenciasDaCcSi001';
import type { PastaC } from './cSimulado';

/*
  As tarefas da CC-SI001, conferidas como a pessoa as faria: pelo terminal.

  Nenhuma abre verde, e a solução de referência fecha todas — levada pelos
  mesmos comandos que o passo a passo manda digitar, porque a tarefa que só o
  motor sabe fechar e a tela não é impossível de vencer com o motor
  inteiramente certo. E cada caminho errado que uma lição existe para mostrar
  tem a sua trava: o vetor que começa no 1, o malloc(n) sem o sizeof, o free
  do vetor antes dos nomes, o media escrito no main.c.
*/

class Sessao {
  arquivos: PastaC;
  estado: EstadoDoC = estadoInicialC();
  execucoes: ExecucaoDoC[] = [];
  constructor(public licao: LicaoDaCcSi001, public entrada = LICOES_DA_CC_SI001[licao].entrada ?? '') {
    this.arquivos = { ...LICOES_DA_CC_SI001[licao].arquivos };
  }
  digitar(linha: string): string {
    const r = interpretarC(linha, { arquivos: this.arquivos, estado: this.estado, entrada: this.entrada });
    this.estado = r.estado;
    if (r.execucao) this.execucoes.push(r.execucao);
    return r.terminal.map(t => t.t).join('');
  }
  escrever(nome: string, texto: string) { this.arquivos = { ...this.arquivos, [nome]: texto }; }
  get ctx(): ContextoDoC { return { arquivos: this.arquivos, execucoes: this.execucoes }; }
  feitas() { return Object.fromEntries(LICOES_DA_CC_SI001[this.licao].metas.map(m => [m.id, m.feita(this.ctx)])); }
}

const GCC = 'gcc -Wall -g -o clube clube.c';
const todas = (s: Sessao) => Object.values(s.feitas()).every(Boolean);

describe('as lições da CC-SI001 abrem com tudo por fazer', () => {
  for (const licao of Object.keys(LICOES_DA_CC_SI001) as LicaoDaCcSi001[]) {
    it(licao, () => {
      const s = new Sessao(licao);
      const verdes = LICOES_DA_CC_SI001[licao].metas.filter(m => m.feita(s.ctx)).map(m => m.id);
      expect(verdes).toEqual([]);
      for (const m of LICOES_DA_CC_SI001[licao].metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
    });
  }
});

describe('o terminal do C', () => {
  it('roda o executável que foi compilado, e não o código do editor', () => {
    const s = new Sessao('compilar');
    s.escrever('clube.c', R.REFERENCIA_COMPILAR);
    expect(s.digitar(GCC)).toBe('');
    expect(s.digitar('./clube')).toBe('Clube Pioneiros\n24 desbravadores em 4 unidades\n6 por unidade\n');
    s.escrever('clube.c', R.REFERENCIA_COMPILAR.replace('Clube Pioneiros', 'Clube Sentinelas'));
    expect(s.digitar('./clube')).toContain('Clube Pioneiros');
    expect(s.digitar(GCC)).toBe('');
    expect(s.digitar('./clube')).toContain('Clube Sentinelas');
  });

  it('recusa a linha do gcc sem -Wall e -g, e o programa sem o ./', () => {
    const s = new Sessao('compilar');
    expect(s.digitar('gcc -o clube clube.c')).toMatch(/^\[simulador\] Escreva -Wall e -g/);
    expect(s.digitar('./clube')).toBe('bash: ./clube: No such file or directory\n');
    s.escrever('clube.c', R.REFERENCIA_COMPILAR);
    s.digitar(GCC);
    expect(s.digitar('clube')).toMatch(/^clube: command not found\n\[simulador\]/);
    expect(s.digitar('ls')).toBe('clube  clube.c\n');
  });

  it('roda o Valgrind com o pid na frente de cada linha', () => {
    const s = new Sessao('vazamento');
    s.digitar(GCC);
    const t = s.digitar('valgrind --leak-check=full ./clube');
    expect(t).toMatch(/^==31407== Memcheck, a memory error detector/);
    expect(t).toContain('definitely lost in loss record');
    expect(t).toContain('1. Ana\n');
  });
});

describe('a referência fecha cada lição pelo terminal', () => {
  it('compilar', () => {
    const s = new Sessao('compilar');
    expect(s.digitar(GCC)).toContain('error:');
    s.escrever('clube.c', R.REFERENCIA_COMPILAR);
    s.digitar(GCC);
    s.digitar('./clube');
    s.escrever('clube.c', R.REFERENCIA_COMPILAR.replace('Pioneiros', 'Pioneiros!'));
    s.digitar('./clube');
    expect(s.feitas()).toEqual({ recusou: true, limpo: true, rodou: true, velho: true });
  });

  it('ponteiros', () => {
    const s = new Sessao('ponteiros');
    s.escrever('clube.c', R.REFERENCIA_PONTEIROS);
    expect(todas(s)).toBe(true);
  });

  it('vetores', () => {
    const s = new Sessao('vetores');
    s.escrever('clube.c', R.REFERENCIA_VETORES);
    expect(todas(s)).toBe(true);
  });

  it('memória', () => {
    const s = new Sessao('memoria');
    s.escrever('clube.c', R.REFERENCIA_MEMORIA);
    expect(todas(s)).toBe(true);
  });

  it('falha de segmentação', () => {
    const s = new Sessao('segfault');
    s.digitar(GCC);
    expect(s.digitar('./clube')).toBe('Segmentation fault (core dumped)\n');
    expect(s.digitar('valgrind ./clube')).toContain('main (clube.c:43)');
    s.escrever('clube.c', R.REFERENCIA_SEGFAULT);
    expect(s.feitas()).toEqual({ caiu: true, onde: true, trata: true });
  });

  it('vários arquivos', () => {
    const s = new Sessao('arquivos');
    expect(s.digitar('gcc -Wall -g -o clube main.c')).toContain("undefined reference to `contar'");
    expect(s.digitar('gcc -Wall -g -o clube main.c unidade.c')).toContain('implicit declaration of function ‘media’');
    s.escrever('unidade.h', R.REFERENCIA_ARQUIVOS_H);
    expect(s.digitar('gcc -Wall -g -o clube main.c unidade.c')).toBe('');
    expect(s.digitar('./clube')).toBe('Falcao: 3 membros\nFalcao: media 12.0 anos\n');
    expect(s.feitas()).toEqual({ ligador: true, cabecalho: true, rodou: true });
  });

  it('vazamento', () => {
    const s = new Sessao('vazamento');
    s.digitar(GCC);
    s.digitar('valgrind --leak-check=full ./clube');
    s.escrever('clube.c', R.REFERENCIA_VAZAMENTO);
    s.digitar(GCC);
    expect(s.digitar('valgrind --leak-check=full ./clube')).toContain('All heap blocks were freed');
    expect(s.feitas()).toEqual({ mostrou: true, consertou: true, conferiu: true });
  });

  it('lista', () => {
    const s = new Sessao('lista');
    s.escrever('clube.c', R.REFERENCIA_LISTA);
    expect(todas(s)).toBe(true);
  });

  it('examinador', () => {
    const s = new Sessao('examinador');
    s.escrever('clube.c', R.REFERENCIA_EXAMINADOR);
    expect(todas(s)).toBe(true);
  });
});

describe('os caminhos errados não fecham', () => {
  const feitas = (licao: LicaoDaCcSi001, codigo: string, arquivo = 'clube.c') => {
    const s = new Sessao(licao);
    s.escrever(arquivo, codigo);
    return s.feitas();
  };

  it('a troca feita no main, sem passar endereços', () => {
    const t = R.REFERENCIA_PONTEIROS.replace('trocar(&falcao, &onca);', '{ int g = falcao; falcao = onca; onca = g; }');
    expect(feitas('ponteiros', t).troca).toBe(false);
  });

  it('a saída da troca escrita à mão', () => {
    const t = R.REFERENCIA_PONTEIROS.replace('printf("Falcao: %d  Onca: %d\\n", falcao, onca);\n    printf("falcao', 'printf("Falcao: 30  Onca: 12\\n");\n    printf("falcao');
    expect(feitas('ponteiros', t).troca).toBe(false);
  });

  it('o laço da soma que começa no 1', () => {
    const t = R.REFERENCIA_VETORES.replace('for (int i = 0; i < n; i++)\n        total', 'for (int i = 1; i < n; i++)\n        total');
    expect(feitas('vetores', t).soma).toBe(false);
  });

  it('o fgets sem tirar o Enter', () => {
    const t = R.REFERENCIA_VETORES.replace('    nome[strcspn(nome, "\\n")] = \'\\0\';\n', '');
    expect(feitas('vetores', t).nome).toBe(false);
  });

  it('o malloc sem o sizeof escreve fora do bloco', () => {
    const t = R.REFERENCIA_MEMORIA.replace('malloc(n * sizeof(int))', 'malloc(n)');
    const f = feitas('memoria', t);
    expect(f.tamanho).toBe(false);
  });

  it('o bloco sem free vaza', () => {
    const t = R.REFERENCIA_MEMORIA.replace('    free(idades);\n', '');
    const f = feitas('memoria', t);
    expect([f.media, f.tamanho, f.free]).toEqual([true, true, false]);
  });

  it('o vetor fixo grande o bastante não é memória dinâmica', () => {
    const t = '#include <stdio.h>\n\nint main(void) {\n    int n;\n    int idades[100];\n    scanf("%d", &n);\n    int soma = 0;\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &idades[i]);\n        soma = soma + idades[i];\n    }\n    printf("Media: %.1f\\n", (double) soma / n);\n    return 0;\n}\n';
    const f = feitas('memoria', t);
    expect([f.media, f.tamanho, f.free]).toEqual([false, false, false]);
  });

  it('as funções escritas no main.c em vez do cabeçalho', () => {
    const s = new Sessao('arquivos');
    s.escrever('main.c', R.REFERENCIA_ARQUIVOS_H.replace(/#.*\n/g, '') + LICOES_DA_CC_SI001.arquivos.arquivos['main.c']);
    expect(s.feitas().cabecalho).toBe(false);
  });

  it('o vetor dos nomes devolvido antes dos nomes', () => {
    const t = R.REFERENCIA_VAZAMENTO.replace('    for (int i = 0; i < n; i++)\n        free(nomes[i]);\n    free(nomes);\n', '    free(nomes);\n    for (int i = 0; i < n; i++)\n        free(nomes[i]);\n');
    expect(feitas('vazamento', t).consertou).toBe(false);
  });

  it('o liberar que lê o prox depois do free', () => {
    const t = R.REFERENCIA_LISTA.replace('        struct no *prox = lista->prox;\n        free(lista);\n        lista = prox;', '        free(lista);\n        lista = lista->prox;');
    /* O gcc já avisa (-Wuse-after-free), e o Valgrind acusa a leitura. */
    expect(feitas('lista', t).liberar).toBe(false);
  });

  it('o remover que esquece o primeiro', () => {
    const t = R.REFERENCIA_LISTA.replace('            if (anterior == NULL)\n                lista = p->prox;\n            else\n                anterior->prox = p->prox;', '            if (anterior != NULL)\n                anterior->prox = p->prox;');
    expect(feitas('lista', t).remover).toBe(false);
  });

  it('o examinador com um vetor fixo de dez unidades', () => {
    const t = R.REFERENCIA_EXAMINADOR
      .replace('struct unidade *unidades = NULL;', 'struct unidade unidades[10];')
      .replace(/ {12}struct unidade \*maior = realloc[\s\S]*?unidades = maior;\n/, '')
      .replace('    free(unidades);\n    return 0;', '    return 0;');
    const f = feitas('examinador', t);
    expect(f['sem-limite']).toBe(false);
  });
});
