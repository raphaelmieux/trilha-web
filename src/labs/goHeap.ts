import { subjacente, tamanhoDe, temPonteiros, type Tipo } from './goTipos';
import { arredondarClasse, lenDoTexto, type Valor, type Celula, type Fatia, type Mapa } from './goValores';

/**
 * O que o `runtime.ReadMemStats` do simulador devolve: o heap como ele fica
 * logo depois de um `runtime.GC()`, medido pelo que ainda se alcança.
 *
 * O Go não guarda conta de bloco nenhum que o programa veja; o que o
 * `HeapAlloc` diz depois de um GC é a soma dos objetos vivos, cada um
 * arredondado para a classe de tamanho do alocador. É essa conta que se faz
 * aqui: percorre-se o que as rotinas e as variáveis globais do programa
 * alcançam, e cada objeto conta uma vez, pelo tamanho que o Go daria a ele.
 * Os números de referência foram medidos no Go 1.24.7, e `goHeap.test.ts`
 * confere a busca do campori contra o Go de verdade.
 *
 * Três coisas erram calado se feitas do jeito óbvio:
 * - **o pedaço guarda a linha inteira.** `strings.Split` devolve fatias da
 *   linha, e não cópias: guardar o nome de uma ficha guarda a linha de onde
 *   ele saiu. Contar cada pedaço pelo próprio tamanho daria 8% a menos na
 *   busca. As funções que devolvem pedaços registram a origem
 *   (`OrigensDeTexto`), e o pedaço vivo conta a linha uma vez;
 * - **texto escrito no programa não mora no heap.** O `"Arara"` de um
 *   literal está no executável;
 * - **a medida é a de quem tem o heap limpo.** O `HeapAlloc` sem um
 *   `runtime.GC()` antes inclui o lixo que ainda não foi recolhido, e isso
 *   depende de quando o GC automático rodou. O simulador mede sempre como se
 *   tivesse acabado de rodar, e a lição manda chamar o GC antes de medir.
 *
 * O que fica de fora, e por isso o número sai perto e não igual: a análise
 * de vivacidade do compilador (uma variável que o resto da função não usa
 * já não segura nada no Go, e aqui segura até a função voltar), a análise de
 * escape (uma fatia pequena que não sai da função mora na pilha no Go, e
 * aqui conta) e o que a biblioteca guarda por dentro, que entra por tamanho
 * fixo em `TAMANHO_DA_BIBLIOTECA`.
 */

/** O heap do runtime e da biblioteca antes de o `main` fazer qualquer coisa, medido no Go 1.24.7. */
export const HEAP_DO_RUNTIME = 86_816;

/** O que cada pacote acrescenta ao heap ao iniciar, medido com um programa que só o importa. */
export const HEAP_DOS_PACOTES: Record<string, number> = {
  flag: 112,
  'encoding/json': 1_440,
  'net/http': 47_944,
};

/**
 * Os tipos da biblioteca que guardam por dentro o que o simulador não
 * representa: o descritor do arquivo aberto, o buffer de um Reader. O Scanner
 * entra sem o buffer de 4 KiB, porque na hora de medir ele quase sempre já
 * acabou de ler: no Go a variável dele está morta e o buffer foi recolhido,
 * e aqui ela continua na função até a função voltar.
 */
const TAMANHO_DA_BIBLIOTECA: Record<string, number> = {
  'bufio.Scanner': 112,
  'bufio.Reader': 64 + 4096,
  'bufio.Writer': 64 + 4096,
  'os.File': 8 + 208,
  'strings.Reader': 32,
  'strings.Builder': 24,
};

/** O limite de pedaços registrados: um laço que fatia texto um milhão de vezes não pode encher a memória do navegador. */
const LIMITE_DE_PEDACOS = 200_000;

/**
 * De onde saíram os pedaços de texto. Um texto do JavaScript não tem
 * identidade, então o pedaço se acha pelo conteúdo: cada conteúdo guarda a
 * fila das linhas de onde saiu, na ordem em que saiu. A medida percorre as
 * fichas na mesma ordem, e o nome e a unidade da mesma ficha caem na mesma
 * linha.
 */
export class OrigensDeTexto {
  private filas = new Map<string, number[]>();
  private tamanhos: number[] = [];
  private total = 0;

  registrar(pai: string, pedacos: string[]): void {
    if (this.total >= LIMITE_DE_PEDACOS) return;
    const id = this.tamanhos.length;
    this.tamanhos.push(lenDoTexto(pai));
    for (const p of pedacos) {
      if (!p || p === pai) continue;
      let f = this.filas.get(p);
      if (!f) { f = []; this.filas.set(p, f); }
      f.push(id);
      this.total++;
    }
  }

  /**
   * Uma leitura das filas, para uma medida. O pedaço fica, de preferência,
   * com uma linha que outro pedaço vivo já segura: o nome e a unidade da
   * mesma ficha saem da mesma linha, e um nome repetido em duas fichas não
   * pode puxar a linha da outra.
   */
  leitura(jaContadas: Set<number>): { origem(s: string): { id: number; bytes: number } | null } {
    const usados = new Map<string, Set<number>>();
    return {
      origem: (s: string) => {
        const f = this.filas.get(s);
        if (!f) return null;
        let u = usados.get(s);
        if (!u) { u = new Set(); usados.set(s, u); }
        let livre = -1;
        for (let i = 0; i < f.length; i++) {
          if (u.has(i)) continue;
          if (jaContadas.has(f[i])) { u.add(i); return { id: f[i], bytes: this.tamanhos[f[i]] }; }
          if (livre < 0) livre = i;
        }
        if (livre < 0) return null;
        u.add(livre);
        return { id: f[livre], bytes: this.tamanhos[f[livre]] };
      },
    };
  }
}

export interface RaizesDoHeap {
  /** As células das variáveis: as das rotinas vivas e as globais do programa. */
  celulas: Iterable<Celula>;
  /** O tipo de elemento de cada fatia criada, quando o executor o sabe. */
  tipoDaBase: WeakMap<Celula[], Tipo>;
  /** Os textos que são constantes do programa e moram no executável. */
  estaticos: Set<string>;
  origens: OrigensDeTexto;
}

export interface MedidaDoHeap { bytes: number; objetos: number }

/** O tamanho de um valor, quando não se sabe o tipo dele: o que o próprio valor diz. */
function tamanhoDoValor(v: Valor): number {
  if (v === null) return 8;
  if (typeof v === 'number' || typeof v === 'boolean') return 8;
  if (typeof v === 'string') return 16;
  switch (v.k) {
    case 'struct': return tamanhoDe(v.t);
    case 'arr': return v.c.length * (v.c.length ? tamanhoDoValor(v.c[0].v) : 0);
    case 'fatia': return 24;
    case 'caixa': return 16;
    default: return 8;
  }
}

const nomeDoTipo = (t: Tipo): string | null => (t.k === 'nomeado' ? `${t.pacote}.${t.nome}` : null);

/**
 * Os objetos de um mapa do Go 1.24, que é uma tabela suíça: até oito entradas
 * moram num grupo só, ao lado do cabeçalho de 48 bytes; acima disso, tabelas
 * de até 1024 lugares, cheias até sete oitavos, de 32 bytes cada, com os
 * grupos num objeto à parte, e um diretório que se parte quando uma enche.
 * Cada grupo são oito bytes de controle e oito lugares. Conferido contra o Go
 * de verdade com 4000 inteiros e 4000 textos: sai igual, byte a byte.
 */
function objetosDoMapa(m: Mapa): { bytes: number; comPonteiros: boolean }[] {
  const n = m.m.size;
  const primeiro = m.m.values().next().value as { chave: Valor; c: Celula } | undefined;
  const lugar = primeiro ? tamanhoDoValor(primeiro.chave) + tamanhoDoValor(primeiro.c.v) : 16;
  const comPonteiros = !!primeiro && [primeiro.chave, primeiro.c.v].some(v => typeof v === 'string' || (v !== null && typeof v === 'object'));
  const grupo = 8 + 8 * lugar;
  if (n <= 8) return [{ bytes: 48, comPonteiros: true }, { bytes: grupo, comPonteiros }];
  const porTabela = 1024 * 7 / 8;
  let tabelas = 1;
  let lugares = 16;
  if (n <= porTabela) while (n > lugares * 7 / 8) lugares *= 2;
  else { lugares = 1024; while (n > tabelas * porTabela) tabelas *= 2; }
  const r = [{ bytes: 48, comPonteiros: true }, { bytes: 8 * tabelas, comPonteiros: true }];
  for (let t = 0; t < tabelas; t++) r.push({ bytes: 32, comPonteiros: true }, { bytes: (lugares / 8) * grupo, comPonteiros });
  return r;
}

/** Mede o heap vivo: cada objeto alcançável uma vez, arredondado para a classe de tamanho. */
export function medirHeapGo(r: RaizesDoHeap): MedidaDoHeap {
  let bytes = 0;
  let objetos = 0;
  const vistos = new Set<object>();
  const linhas = new Set<number>();
  const donas = new Set<Celula>();
  const apontadas: Celula[] = [];
  const leitura = r.origens.leitura(linhas);
  // Uma fila, e não uma pilha: os pedaços vivos se visitam na ordem em que
  // nasceram, que é a ordem em que as linhas foram registradas.
  const pilha: Valor[] = [];
  let proximo = 0;

  // O objeto com ponteiros acima de 512 bytes ocupa a classe do tamanho mais o cabeçalho.
  const contar = (n: number, comPonteiros = false) => {
    if (n <= 0) return;
    bytes += arredondarClasse(comPonteiros && n > 512 && n <= 32768 - 8 ? n + 8 : n);
    objetos++;
  };
  const texto = (s: string) => {
    if (!s || r.estaticos.has(s)) return;
    const o = leitura.origem(s);
    if (o) {
      if (!linhas.has(o.id)) { linhas.add(o.id); contar(o.bytes); }
      return;
    }
    contar(lenDoTexto(s));
  };
  const celulasDe = (cs: Celula[]) => { for (const c of cs) { donas.add(c); pilha.push(c.v); } };

  for (const c of r.celulas) { donas.add(c); pilha.push(c.v); }
  while (proximo < pilha.length) {
    const v = pilha[proximo++];
    if (v === null || typeof v === 'number' || typeof v === 'boolean') continue;
    if (typeof v === 'string') { texto(v); continue; }
    switch (v.k) {
      case 'struct': {
        const nome = nomeDoTipo(v.t);
        if (nome && TAMANHO_DA_BIBLIOTECA[nome] && !vistos.has(v)) { vistos.add(v); contar(TAMANHO_DA_BIBLIOTECA[nome]); }
        celulasDe(v.c);
        break;
      }
      case 'arr': celulasDe(v.c); break;
      case 'fatia': {
        const f = v as Fatia;
        if (vistos.has(f.base)) break;
        vistos.add(f.base);
        const el = r.tipoDaBase.get(f.base);
        const tam = el ? tamanhoDe(el) : (f.base.length ? tamanhoDoValor(f.base[0].v) : 0);
        contar(f.base.length * tam, el ? temPonteiros(el) : f.base.some(c => c.v !== null && typeof c.v === 'object' || typeof c.v === 'string'));
        celulasDe(f.base);
        break;
      }
      case 'mapa': {
        if (vistos.has(v)) break;
        vistos.add(v);
        for (const o of objetosDoMapa(v)) contar(o.bytes, o.comPonteiros);
        for (const e of v.m.values()) { pilha.push(e.chave); donas.add(e.c); pilha.push(e.c.v); }
        break;
      }
      case 'ptr': {
        if (vistos.has(v.c)) break;
        vistos.add(v.c);
        apontadas.push(v.c);
        pilha.push(v.c.v);
        break;
      }
      case 'caixa': {
        // A interface guarda um ponteiro para uma cópia do valor, menos quando o
        // valor já é um ponteiro ou é um inteiro pequeno, que o runtime tem pronto.
        if (vistos.has(v)) break;
        vistos.add(v);
        const x = v.v;
        const pequeno = typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 256;
        const ehPonteiro = x !== null && typeof x === 'object' && (x.k === 'ptr' || x.k === 'mapa' || x.k === 'canal' || x.k === 'func');
        if (!pequeno && !ehPonteiro && x !== null && typeof x !== 'boolean') contar(subjacente(v.t).k === 'basico' && typeof x === 'string' ? 16 : tamanhoDe(v.t));
        pilha.push(x);
        break;
      }
      case 'canal': {
        if (vistos.has(v)) break;
        vistos.add(v);
        contar(96 + v.cap * (v.fila.length ? tamanhoDoValor(v.fila[0]) : 8));
        for (const x of v.fila) pilha.push(x);
        break;
      }
      case 'func': {
        if (vistos.has(v)) break;
        vistos.add(v);
        if (v.capt.size) {
          contar(8 + 8 * v.capt.size);
          for (const c of v.capt.values()) { if (!vistos.has(c)) { vistos.add(c); apontadas.push(c); pilha.push(c.v); } }
        }
        if (v.recv) pilha.push(v.recv.v);
        break;
      }
    }
  }
  // Uma célula apontada que não mora dentro de um objeto já contado (uma
  // fatia, um struct, um mapa) é uma alocação própria: o `&Tabela{}`, o `new(T)`.
  for (const c of apontadas) if (!donas.has(c)) contar(tamanhoDoValor(c.v));
  return { bytes, objetos };
}
