/**
 * A memória de um processo de 64 bits, do jeito que a vereda a desenha:
 * o texto lido do programa (as constantes de texto, só de leitura), as
 * variáveis globais, a pilha que desce e a área do `malloc`.
 *
 * Os endereços são os de um executável PIE no Linux — 0x5555… para o
 * programa e o heap, 0x7fff… para a pilha —, para o `%p` da lição mostrar o
 * que o computador do clube mostraria. Debaixo do Valgrind o heap é o dele,
 * em 0x4a7c…, com uma faixa vigiada de cada lado de cada bloco.
 *
 * Ler ou escrever fora de tudo isso é a falha de segmentação: o endereço 0
 * não pertence a nada, e é por isso que seguir um ponteiro nulo derruba o
 * programa em vez de devolver lixo.
 */

export class Sinal extends Error {
  /** A pilha de chamadas no instante da falha: o Valgrind a escreve depois que o processo já morreu. */
  pilha: string[] = [];
  estouroDePilha = false;
  constructor(public nome: 'SIGSEGV' | 'SIGABRT' | 'SIGFPE', public endereco = 0, public mensagem = '') { super(nome); }
}

export interface Regiao {
  nome: 'texto' | 'dados' | 'pilha' | 'heap' | 'codigo';
  base: number;
  bytes: Uint8Array;
  somenteLeitura?: boolean;
}

export interface Bloco {
  endereco: number;
  tamanho: number;
  livre: boolean;
  pilhaDoMalloc: string[];
  pilhaDoFree?: string[];
  /** O bloco da glibc que guarda o buffer da saída: entra na conta do Valgrind, nunca num vazamento. */
  interno?: boolean;
  quem?: 'malloc' | 'calloc' | 'realloc';
}

export const BASE_TEXTO = 0x555555556000;
export const BASE_DADOS = 0x555555558010;
export const BASE_CODIGO = 0x555555555000;
export const BASE_HEAP_VALGRIND = 0x4a7c040;
export const TOPO_PILHA = 0x7fffffffe000;
const TAM_PILHA = 8 * 1024 * 1024;
const TAM_HEAP = 32 * 1024 * 1024;

export class Memoria {
  regioes: Regiao[] = [];
  blocos: Bloco[] = [];
  heapLivre = new Map<number, number[]>();
  topoHeap: number;
  texto: Regiao;
  dados: Regiao;
  pilha: Regiao;
  heap: Regiao;
  usoDoTexto = 0;
  usoDosDados = 0;
  /** As contas do "total heap usage" do Valgrind: cada pedido e cada devolução, válida ou não. */
  allocs = 0;
  frees = 0;
  bytesAlocados = 0;
  /** Os blocos vivos por endereço: procurar na lista inteira a cada `free` deixava o programa de milhares de blocos quadrático. */
  private vivosPorEndereco = new Map<number, Bloco>();

  constructor(public valgrind: boolean) {
    this.texto = { nome: 'texto', base: BASE_TEXTO, bytes: new Uint8Array(BASE_DADOS - 0x10 - BASE_TEXTO), somenteLeitura: true };
    this.dados = { nome: 'dados', base: BASE_DADOS, bytes: new Uint8Array(1 << 22) };
    this.pilha = { nome: 'pilha', base: TOPO_PILHA - TAM_PILHA, bytes: new Uint8Array(TAM_PILHA) };
    this.heap = { nome: 'heap', base: 0, bytes: new Uint8Array(0) };
    this.topoHeap = 0;
    this.regioes = [this.texto, this.dados, this.pilha];
  }

  /**
   * O heap começa logo depois das globais, na página seguinte — com poucas
   * globais, em 0x5555555592a0, que é onde o primeiro `malloc` do computador
   * do clube cai. Chamado depois de as globais terem lugar.
   */
  fecharDados(): void {
    const fimDados = this.dados.base + this.usoDosDados;
    const baseHeap = this.valgrind ? BASE_HEAP_VALGRIND : Math.ceil(fimDados / 0x1000) * 0x1000 + 0x2a0;
    this.dados.bytes = this.dados.bytes.subarray(0, (this.valgrind ? Math.ceil(fimDados / 0x1000) * 0x1000 : baseHeap - 0x40) - this.dados.base);
    this.heap = { nome: 'heap', base: baseHeap - 0x40, bytes: new Uint8Array(TAM_HEAP) };
    this.topoHeap = baseHeap;
    this.regioes = [this.texto, this.dados, this.pilha, this.heap];
  }

  regiao(end: number, tam: number): Regiao | null {
    for (const r of this.regioes) if (end >= r.base && end + tam <= r.base + r.bytes.length) return r;
    return null;
  }

  /** O bloco do heap em que o endereço cai, vivo ou já liberado, para o Valgrind dizer onde. */
  blocoDe(end: number): Bloco | undefined {
    let melhor: Bloco | undefined;
    for (const b of this.blocos) {
      if (end >= b.endereco && end < b.endereco + Math.max(1, b.tamanho)) {
        if (!melhor || (melhor.livre && !b.livre)) melhor = b;
      }
    }
    return melhor;
  }

  /** Guarda constantes de texto e globais, cada coisa na sua área. */
  reservarTexto(bytes: number[]): number {
    const end = this.texto.base + this.usoDoTexto;
    this.texto.bytes.set(bytes, this.usoDoTexto);
    this.usoDoTexto += bytes.length;
    return end;
  }

  reservarDados(tam: number, alin: number): number {
    this.usoDosDados = Math.ceil(this.usoDosDados / alin) * alin;
    const end = this.dados.base + this.usoDosDados;
    this.usoDosDados += Math.max(1, tam);
    return end;
  }

  /**
   * O `malloc` da glibc: o pedaço tem o tamanho pedido mais oito, arredondado
   * para dezesseis, e o liberado volta para uma lista por tamanho, de onde o
   * próximo do mesmo tamanho sai — é o tcache, e é por isso que o ponteiro
   * liberado e o novo às vezes são o mesmo endereço.
   */
  malloc(tam: number, pilha: string[], quem: Bloco['quem'] = 'malloc', interno = false): number {
    if (tam < 0 || tam > TAM_HEAP / 2) return 0;
    let end: number;
    if (this.valgrind) {
      end = this.topoHeap;
      this.topoHeap += Math.ceil(Math.max(tam, 1) / 16) * 16 + 32;
      this.topoHeap = Math.ceil(this.topoHeap / 16) * 16;
    } else {
      const pedaco = Math.max(32, Math.ceil((tam + 8) / 16) * 16);
      const lista = this.heapLivre.get(pedaco);
      if (lista?.length) end = lista.pop()!;
      else { end = this.topoHeap; this.topoHeap += pedaco; }
    }
    if (end + tam > this.heap.base + this.heap.bytes.length) return 0;
    this.allocs++;
    this.bytesAlocados += tam;
    this.vivos.bytes += tam;
    this.vivos.blocos++;
    // o DHAT marca o pico pelos bytes, e só o troca por um maior
    if (this.vivos.bytes > this.pico.bytes) this.pico = { ...this.vivos };
    const bloco: Bloco = { endereco: end, tamanho: tam, livre: false, pilhaDoMalloc: pilha, quem, interno };
    this.blocos.push(bloco);
    this.vivosPorEndereco.set(end, bloco);
    return end;
  }

  /** O que o heap tem agora e o maior que já teve, para o DHAT. */
  vivos = { bytes: 0, blocos: 0 };
  pico = { bytes: 0, blocos: 0 };

  /** Devolve um bloco da biblioteca no fim do programa, sem pilha: nenhum relatório fala dele. */
  liberarInterno(b: Bloco): void {
    if (b.livre) return;
    if (this.vivosPorEndereco.get(b.endereco) === b) this.vivosPorEndereco.delete(b.endereco);
    b.livre = true;
    this.frees++;
    this.vivos.bytes -= b.tamanho;
    this.vivos.blocos--;
  }

  liberar(b: Bloco, pilha: string[]): void {
    if (this.vivosPorEndereco.get(b.endereco) === b) this.vivosPorEndereco.delete(b.endereco);
    if (!b.livre) { this.vivos.bytes -= b.tamanho; this.vivos.blocos--; }
    b.livre = true;
    b.pilhaDoFree = pilha;
    this.frees++;
    if (!this.valgrind) {
      const pedaco = Math.max(32, Math.ceil((b.tamanho + 8) / 16) * 16);
      const lista = this.heapLivre.get(pedaco) ?? [];
      const proximo = lista[lista.length - 1] ?? 0;
      lista.push(b.endereco);
      this.heapLivre.set(pedaco, lista);
      // O tcache guarda no começo do bloco o próximo da lista, embaralhado
      // pelo "safe-linking": (endereço >> 12) ^ próximo. É por isso que ler
      // um bloco liberado devolve um número estranho, e não o que estava lá.
      const r = this.regiao(b.endereco, 8);
      if (r && b.tamanho >= 8) {
        const o = b.endereco - r.base;
        new DataView(r.bytes.buffer).setBigUint64(o, BigInt(Math.floor(b.endereco / 4096)) ^ BigInt(proximo), true);
      }
    }
  }

  vivo(end: number): Bloco | undefined {
    const b = this.vivosPorEndereco.get(end);
    return b && !b.livre ? b : undefined;
  }
}

