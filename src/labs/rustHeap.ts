import type { Tipo, Unificador } from './rustTipos';
import type { InfoAdt } from './rustAnalisador';
import { ehObj, type Valor } from './rustValores';

/**
 * O heap do simulador de Rust, para o Valgrind e para o relógio da CC-SI005.
 *
 * Os valores do executor são objetos do JavaScript, e um `String` não tem
 * bloco nenhum de verdade. O que este módulo faz é contar os blocos que o
 * Rust pediria, nos tamanhos em que ele os pediria, medidos contra o cargo
 * 1.97 com um alocador que escreve cada pedido:
 *
 * - texto e vetor feitos de uma vez (`to_string`, `clone`, `vec![]`,
 *   `String::from`) pedem o tamanho exato, e zero não pede nada;
 * - crescer pede o dobro, ou o que falta, ou o mínimo do tipo — 8 para
 *   bytes, 4 para itens de até 1 KiB, 1 acima disso —, o que for maior. É
 *   um `realloc`, que o Valgrind conta como um pedido e uma devolução;
 * - o `HashMap` pede baldes em potência de dois, com um byte de controle
 *   por balde mais 16, e cresce quando passa de 7/8 deles;
 * - o std pede nove blocos antes do `main`, o buffer de 1 KiB da saída na
 *   primeira escrita e o de 8 KiB da entrada na primeira leitura.
 *
 * Quem devolve é uma varredura: entre uma instrução e outra, quando o que
 * se pediu desde a última passa de meio KiB ou de 0,5% do que está vivo, tudo o
 * que nenhum quadro vivo alcança volta ao heap. Não é o `drop` na hora
 * exata, e por isso o pico do DHAT pode sair acima do de verdade — nunca
 * abaixo, e no máximo por 1 KiB ou 1%. Os totais do fim são os mesmos,
 * porque o Rust devolve tudo o que ninguém vazou. Vazar é decisão explícita no Rust — `leak`,
 * `mem::forget` —, e o bloco vazado sai da varredura.
 */

export type ComoPediu = 'malloc' | 'realloc' | 'calloc';

interface Bloco {
  id: number;
  bytes: number;
  quem: ComoPediu;
  pilha: string[];
  livre: boolean;
  /** Vazado de propósito: a varredura não o devolve. */
  perdido?: boolean;
  /** Filho de um vazado: o Valgrind o chama de indiretamente perdido. */
  indireto?: boolean;
  /** Do std: o Valgrind o acha pelas globais no fim. */
  doStd?: boolean;
}

/** O que cada objeto do executor tem no heap: o bloco e quantos itens (ou bytes) cabem nele. */
interface Posse { bloco?: Bloco; cap: number; item: number; tipo: 'texto' | 'vetor' | 'mapa' | 'caixa' }

/** Os pedidos do std antes do `main`, e o que fica vivo enquanto ele roda: medidos no cargo 1.97. */
export const STD_ANTES = { allocs: 9, bytes: 2620, picoBytes: 1736, picoBlocos: 3 };
const STD_VIVO_NO_MAIN = [544, 4];

export class HeapRust {
  allocs = 0;
  frees = 0;
  total = 0;
  vivosBytes = 0;
  vivosBlocos = 0;
  pico = { bytes: 0, blocos: 0 };
  blocos = new Map<number, Bloco>();
  private proximo = 1;
  posse = new WeakMap<object, Posse>();
  desdeAVarredura = 0;
  /** Bytes pedidos desde a última varredura: é por eles que ela volta. */
  bytesDesdeAVarredura = 0;
  saida?: Bloco;
  entrada?: Bloco;
  private stdNoMain: Bloco[] = [];

  constructor(public pilhaAgora: () => string[]) {
    this.allocs = STD_ANTES.allocs;
    this.frees = STD_ANTES.allocs - STD_VIVO_NO_MAIN.length;
    this.total = STD_ANTES.bytes;
    this.pico = { bytes: STD_ANTES.picoBytes, blocos: STD_ANTES.picoBlocos };
    for (const b of STD_VIVO_NO_MAIN) {
      const bl: Bloco = { id: this.proximo++, bytes: b, quem: 'malloc', pilha: [], livre: false, doStd: true };
      this.blocos.set(bl.id, bl);
      this.vivosBytes += b;
      this.vivosBlocos++;
      this.stdNoMain.push(bl);
    }
  }

  private novo(bytes: number, quem: ComoPediu, doStd = false): Bloco {
    const b: Bloco = { id: this.proximo++, bytes, quem, pilha: doStd ? [] : this.pilhaAgora(), livre: false, doStd };
    this.blocos.set(b.id, b);
    this.allocs++;
    this.total += bytes;
    this.vivosBytes += bytes;
    this.vivosBlocos++;
    this.desdeAVarredura++;
    this.bytesDesdeAVarredura += bytes;
    this.subiu();
    return b;
  }

  private subiu() {
    if (this.vivosBytes > this.pico.bytes) this.pico = { bytes: this.vivosBytes, blocos: this.vivosBlocos };
  }

  devolver(b: Bloco) {
    if (b.livre) return;
    b.livre = true;
    this.frees++;
    this.vivosBytes -= b.bytes;
    this.vivosBlocos--;
  }

  /** A varredura errou: o objeto que ela devolveu ainda estava em uso. */
  private ressuscitar(b: Bloco) {
    if (!b.livre) return;
    b.livre = false;
    this.frees--;
    this.vivosBytes += b.bytes;
    this.vivosBlocos++;
    this.subiu();
  }

  /** O `realloc` do crescimento: um pedido novo e a devolução do antigo, como o Valgrind conta. */
  private realocar(p: Posse, novaCap: number) {
    const bytes = novaCap * p.item;
    const velho = p.bloco;
    if (velho) this.ressuscitar(velho);
    // o velho volta antes de o novo contar para o pico: é assim que o DHAT
    // mede um realloc, e é por isso que o vetor dobrando não faz pico com as
    // duas cópias juntas
    if (velho) this.devolver(velho);
    const novo = this.novo(bytes, velho ? 'realloc' : 'malloc');
    p.bloco = bytes ? novo : undefined;
    p.cap = novaCap;
  }

  /** O buffer da saída padrão: 1 KiB na primeira escrita, devolvido no fim. */
  escreveuNaSaida() { if (!this.saida) { this.saida = this.novo(1024, 'malloc', true); } }
  /** O da entrada padrão: 8 KiB na primeira leitura, que o std nunca devolve. */
  leuDaEntrada() { if (!this.entrada) { this.entrada = this.novo(8192, 'malloc', true); } }

  conhece(o: object) { return this.posse.has(o); }

  /** Um bloco pedido e devolvido dentro do mesmo nativo: o rascunho da ordenação, o vetor que o `args` clona. */
  temporario(bytes: number) {
    if (bytes <= 0) return;
    const b = this.novo(bytes, 'malloc');
    this.devolver(b);
  }

  /** Um objeto que acabou de nascer, com `cap` itens de `item` bytes. */
  registrar(o: object, tipo: Posse['tipo'], cap: number, item: number, quem: ComoPediu = 'malloc') {
    const p: Posse = { cap, item, tipo };
    if (cap * item > 0) p.bloco = this.novo(cap * item, quem);
    this.posse.set(o, p);
    return p;
  }

  /** Cresce como o `RawVec` do Rust: o dobro, o que falta ou o mínimo do tipo. */
  crescerAte(o: object, precisa: number) {
    const p = this.posse.get(o);
    if (!p) return;
    if (p.bloco?.livre) this.ressuscitar(p.bloco);
    if (p.tipo === 'mapa') { this.crescerMapa(p, precisa); return; }
    if (precisa <= p.cap) return;
    const minimo = p.item === 1 ? 8 : p.item <= 1024 ? 4 : 1;
    this.realocar(p, Math.max(p.cap * 2, precisa, minimo));
  }

  /** Encolhe para o tamanho certo (`shrink_to_fit`, `into_boxed_str`): também é um `realloc` quando muda. */
  encolher(o: object, len: number) {
    const p = this.posse.get(o);
    if (!p || p.cap === len) return;
    if (!len) { if (p.bloco) this.devolver(p.bloco); p.bloco = undefined; p.cap = 0; return; }
    this.realocar(p, len);
  }

  private crescerMapa(p: Posse, itens: number) {
    const capDe = (b: number) => (b < 8 ? b - 1 : (b / 8) * 7);
    const baldes = p.cap;
    if (baldes && itens <= capDe(baldes)) return;
    if (!itens) return;
    const alvo = Math.max(itens, baldes ? capDe(baldes) + 1 : itens);
    const nb = baldesPara(alvo);
    const velho = p.bloco;
    // o hashbrown pede a tabela nova e só depois devolve a velha: são dois blocos, e não um realloc
    p.bloco = this.novo(bytesDoMapa(nb, p.item), 'malloc');
    if (velho) this.devolver(velho);
    p.cap = nb;
  }

  /** Vazar de propósito: o bloco e tudo o que ele alcança ficam de fora da varredura. */
  vazar(v: Valor) {
    let primeiro = true;
    const visto = new Set<object>();
    const andar = (x: Valor) => {
      if (!ehObj(x) || visto.has(x)) return;
      visto.add(x);
      const p = this.posse.get(x);
      if (p?.bloco && !p.bloco.livre) {
        p.bloco.perdido = true;
        if (!primeiro) p.bloco.indireto = true;
      }
      if (p?.bloco) primeiro = false;
      for (const f of filhos(x)) andar(f);
    };
    andar(v);
  }

  /**
   * A varredura: marca o que as raízes alcançam e devolve o resto. As raízes
   * são os quadros vivos; os objetos que só o JavaScript segura no meio de
   * uma expressão podem cair aqui antes da hora, e voltam vivos se forem
   * usados de novo.
   */
  /**
   * A hora de varrer: quando o que se pediu desde a última passa de meio KiB
   * ou de 0,5% do que está vivo. O lixo que espera a próxima varredura é o
   * que o pico pode ter a mais que o de verdade; somado ao que uma instrução
   * pede antes de a varredura chegar, fica abaixo de 1 KiB ou 1%.
   */
  horaDeVarrer() { return this.bytesDesdeAVarredura > Math.max(512, this.vivosBytes / 200); }

  varrer(raizes: Iterable<Valor>) {
    this.desdeAVarredura = 0;
    this.bytesDesdeAVarredura = 0;
    const marcados = new Set<Bloco>();
    const visto = new Set<object>();
    const pilha: Valor[] = [...raizes];
    while (pilha.length) {
      const x = pilha.pop()!;
      if (!ehObj(x) || visto.has(x)) continue;
      visto.add(x);
      const p = this.posse.get(x);
      if (p?.bloco) marcados.add(p.bloco);
      for (const f of filhos(x)) pilha.push(f);
    }
    for (const b of this.blocos.values()) {
      if (b.livre || b.doStd || b.perdido || marcados.has(b)) continue;
      this.devolver(b);
    }
  }

  /**
   * O fim do processo. No fim normal o Rust devolve tudo o que é dele — só o
   * vazado e o buffer da entrada ficam; o std devolve o da saída e um bloco
   * de 4 bytes. No `process::exit` nada se desenrola: o que estava vivo fica,
   * e o Valgrind o acha pela pilha.
   */
  terminar(como: 'normal' | 'exit') {
    for (const b of this.blocos.values()) {
      if (b.livre) continue;
      if (b === this.entrada) continue;
      if (b.doStd && b.bytes === 544 && this.stdNoMain.includes(b)) continue;
      if (b.perdido) continue;
      if (como === 'exit' && !b.doStd) continue;
      this.devolver(b);
    }
  }

  vivos(): Bloco[] { return [...this.blocos.values()].filter(b => !b.livre); }
}

function filhos(x: Extract<Valor, { k: string }>): Valor[] {
  switch (x.k) {
    case 'V': case 'A': case 'U': return x.itens;
    case 'Fat': return x.base;
    case 'T': case 'E': return x.campos;
    case 'B': return [x.v];
    case 'M': return [...x.chaves, ...x.valores];
    case 'R': { try { const v = x.lugar.ler(); return [v]; } catch { return []; } }
    case 'Entrada': return [x.mapa, x.chave];
    case 'I': return x.fonte !== undefined ? [x.fonte] : [];
    case 'F': return x.amb ? [...x.amb.celulas.values()].map(c => c.v as Valor) : [];
    default: return [];
  }
}

/** Quantos baldes o hashbrown pede para guardar `n` itens. */
export function baldesPara(n: number): number {
  if (n < 4) return 4;
  if (n < 8) return 8;
  let b = 1;
  const alvo = Math.ceil((n * 8) / 7);
  while (b < alvo) b *= 2;
  return b;
}

/** Os bytes de uma tabela do hashbrown: os itens, alinhados a 16, e um byte de controle por balde mais 16. */
export function bytesDoMapa(baldes: number, item: number): number {
  const itens = Math.ceil((baldes * item) / 16) * 16;
  return itens + baldes + 16;
}

// ---------------- tamanhos ----------------

/** O tamanho e o alinhamento de um tipo, pelas regras de layout do Rust. */
export function tamanhoDe(t: Tipo, u: Unificador, adts: Map<string, InfoAdt>, fundo = 0): { tam: number; al: number } {
  t = u.raso(t);
  if (fundo > 8) return { tam: 8, al: 8 };
  switch (t.k) {
    case 'prim': {
      const n = t.n;
      if (n === 'bool' || n === 'u8' || n === 'i8') return { tam: 1, al: 1 };
      if (n === 'u16' || n === 'i16') return { tam: 2, al: 2 };
      if (n === 'u32' || n === 'i32' || n === 'f32' || n === 'char') return { tam: 4, al: 4 };
      if (n === 'u128' || n === 'i128') return { tam: 16, al: 16 };
      if (n === 'str') return { tam: 16, al: 8 };
      return { tam: 8, al: 8 };
    }
    case 'ref': {
      const a = u.raso(t.alvo);
      const gordo = (a.k === 'prim' && a.n === 'str') || (a.k === 'arranjo' && a.n === undefined) || a.k === 'dyn';
      return { tam: gordo ? 16 : 8, al: 8 };
    }
    case 'tupla': return juntar(t.itens.map(x => tamanhoDe(x, u, adts, fundo + 1)));
    case 'arranjo': {
      if (t.n === undefined) return { tam: 16, al: 8 };
      const i = tamanhoDe(t.item, u, adts, fundo + 1);
      return { tam: i.tam * t.n, al: i.al };
    }
    case 'adt': {
      switch (t.nome) {
        case 'String': case 'Vec': return { tam: 24, al: 8 };
        case 'Box': {
          const a = t.args[0] ? u.raso(t.args[0]) : undefined;
          return { tam: a && a.k === 'prim' && a.n === 'str' ? 16 : 8, al: 8 };
        }
        case 'HashMap': case 'HashSet': return { tam: 48, al: 8 };
        case 'BTreeMap': return { tam: 24, al: 8 };
        case 'Instant': case 'Duration': return { tam: 16, al: 8 };
        case 'Option': {
          const i = tamanhoDe(t.args[0], u, adts, fundo + 1);
          if (temNicho(t.args[0], u)) return i;
          return comEtiqueta([i]);
        }
        case 'Result': {
          const a = tamanhoDe(t.args[0], u, adts, fundo + 1);
          const b = tamanhoDe(t.args[1], u, adts, fundo + 1);
          if (temNicho(t.args[0], u) && b.tam === 0) return a;
          return comEtiqueta([a, b]);
        }
        case 'Ordering': return { tam: 1, al: 1 };
      }
      const a = adts.get(t.nome);
      if (!a) return { tam: 8, al: 8 };
      if (a.tipo === 'struct') {
        const campos = [...(a.campos?.map(c => c.tipo) ?? []), ...(a.tupla ?? [])];
        return juntar(campos.map(c => tamanhoDe(c, u, adts, fundo + 1)));
      }
      const variantes = a.variantes ?? [];
      if (!variantes.length) return { tam: 0, al: 1 };
      const cada = variantes.map(v => juntar([...(v.campos?.map(c => c.tipo) ?? []), ...(v.tupla ?? [])].map(c => tamanhoDe(c, u, adts, fundo + 1))));
      if (cada.every(c => c.tam === 0)) return { tam: variantes.length > 1 ? 1 : 0, al: 1 };
      return comEtiqueta(cada);
    }
    default: return { tam: 8, al: 8 };
  }
}

/** Os campos de uma struct, na ordem que o Rust escolhe: do mais alinhado para o menos, sem buracos. */
function juntar(cs: { tam: number; al: number }[]): { tam: number; al: number } {
  if (!cs.length) return { tam: 0, al: 1 };
  const al = Math.max(...cs.map(c => c.al));
  const ord = [...cs].sort((a, b) => b.al - a.al);
  let tam = 0;
  for (const c of ord) { tam = Math.ceil(tam / c.al) * c.al + c.tam; }
  return { tam: Math.ceil(tam / al) * al, al };
}

/** Um enum: a maior variante e a etiqueta, no alinhamento da mais alinhada. */
function comEtiqueta(vs: { tam: number; al: number }[]): { tam: number; al: number } {
  const al = Math.max(1, ...vs.map(v => v.al));
  const maior = Math.max(0, ...vs.map(v => v.tam));
  return { tam: Math.ceil((maior + al) / al) * al, al };
}

/** Os tipos em que um valor proibido (o ponteiro nulo) guarda o `None` de graça. */
function temNicho(t: Tipo, u: Unificador): boolean {
  t = u.raso(t);
  if (t.k === 'ref') return true;
  if (t.k === 'prim') return t.n === 'bool' || t.n === 'char';
  if (t.k === 'adt') return ['String', 'Vec', 'Box', 'HashMap', 'HashSet', 'BTreeMap'].includes(t.nome);
  return false;
}

// ---------------- o que o Valgrind escreve ----------------

const milhar = (n: number) => n.toLocaleString('en-US');

/** O memcheck no fim: o resumo do heap e, com `--leak-check=full`, os blocos perdidos. */
export function resumoDoMemcheck(h: HeapRust, P: string, cheio: boolean, programa: string): string {
  const vivos = h.vivos();
  const bytesVivos = vivos.reduce((s, b) => s + b.bytes, 0);
  let t = `${P} \n${P} HEAP SUMMARY:\n${P}     in use at exit: ${milhar(bytesVivos)} bytes in ${milhar(vivos.length)} blocks\n${P}   total heap usage: ${milhar(h.allocs)} allocs, ${milhar(h.frees)} frees, ${milhar(h.total)} bytes allocated\n${P} \n`;
  const tipoDe = (b: Bloco) => (b.perdido ? (b.indireto ? 'indirectly' : 'definitely') : 'still');
  let erros = 0;
  if (!vivos.length) {
    t += `${P} All heap blocks were freed -- no leaks are possible\n${P} \n`;
  } else {
    if (cheio) {
      type Reg = { tipo: string; pilha: string[]; quem: ComoPediu; blocos: Bloco[]; indiretos: number };
      const regs = new Map<string, Reg>();
      for (const b of vivos) {
        const tipo = tipoDe(b);
        const k = `${tipo}|${b.quem}|${b.pilha.join('|')}`;
        const r = regs.get(k) ?? { tipo, pilha: b.pilha, quem: b.quem, blocos: [], indiretos: 0 };
        r.blocos.push(b);
        regs.set(k, r);
      }
      // os indiretos de cada perda direta: os filhos vazados junto dela, contados pela pilha de quem vazou
      const indiretos = vivos.filter(b => tipoDe(b) === 'indirectly').reduce((s, b) => s + b.bytes, 0);
      const diretas = [...regs.values()].filter(r => r.tipo === 'definitely');
      if (diretas.length === 1) diretas[0].indiretos = indiretos;
      const sz = (r: Reg) => r.blocos.reduce((s, b) => s + b.bytes, 0) + r.indiretos;
      const lista = [...regs.values()].sort((a, b) => (sz(a) - sz(b)) || (a.blocos.length - b.blocos.length));
      const nomeT: Record<string, string> = { definitely: 'definitely lost', indirectly: 'indirectly lost', still: 'still reachable' };
      lista.forEach((r, i) => {
        if (r.tipo !== 'definitely') return;
        erros++;
        const diretos = r.blocos.reduce((s, b) => s + b.bytes, 0);
        const tam = r.indiretos ? `${milhar(diretos + r.indiretos)} (${milhar(diretos)} direct, ${milhar(r.indiretos)} indirect) bytes` : `${milhar(diretos)} bytes`;
        t += `${P} ${tam} in ${milhar(r.blocos.length)} blocks are ${nomeT[r.tipo]} in loss record ${i + 1} of ${lista.length}\n`;
        t += `${P}    at 0x4846828: ${r.quem} (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)\n`;
        for (const f of r.pilha) t += `${P}    by 0x11D5F8: ${f}\n`;
        t += `${P}    by 0x11D88D: main (in ${programa})\n${P} \n`;
      });
    } else {
      erros = 0;
    }
    const soma = (k: string) => { const bs = vivos.filter(b => tipoDe(b) === k); return `${milhar(bs.reduce((s, b) => s + b.bytes, 0))} bytes in ${milhar(bs.length)} blocks`; };
    t += `${P} LEAK SUMMARY:\n${P}    definitely lost: ${soma('definitely')}\n${P}    indirectly lost: ${soma('indirectly')}\n${P}      possibly lost: 0 bytes in 0 blocks\n${P}    still reachable: ${soma('still')}\n${P}         suppressed: 0 bytes in 0 blocks\n`;
    if (cheio && vivos.some(b => tipoDe(b) === 'still')) t += `${P} Reachable blocks (those to which a pointer was found) are not shown.\n${P} To see them, rerun with: --leak-check=full --show-leak-kinds=all\n`;
    if (!cheio) t += `${P} Rerun with --leak-check=full to see details of leaked memory\n`;
    t += `${P} \n`;
  }
  t += `${P} For lists of detected and suppressed errors, rerun with: -s\n${P} ERROR SUMMARY: ${erros} errors from ${erros} contexts (suppressed: 0 from 0)\n`;
  return t;
}

/** O DHAT no fim: o total, o pico (t-gmax) e o que sobrou (t-end). */
export function resumoDoDhat(h: HeapRust, P: string, pacote = 'clube'): string {
  const fim = h.vivos();
  return `${P} \n${P} Total:     ${milhar(h.total)} bytes in ${milhar(h.allocs)} blocks\n${P} At t-gmax: ${milhar(h.pico.bytes)} bytes in ${milhar(h.pico.blocos)} blocks\n${P} At t-end:  ${milhar(fim.reduce((s, b) => s + b.bytes, 0))} bytes in ${milhar(fim.length)} blocks\n${P} [simulador] As leituras e as escritas no heap (Reads, Writes) não são contadas aqui.\n${P} \n${P} To view the resulting profile, open\n${P}   file:///usr/libexec/valgrind/dh_view.html\n${P} in a web browser, click on "Load...", and then select the file\n${P}   /home/desbravador/${pacote}/dhat.out.${P.replace(/=/g, '')}\n${P} The text at the bottom explains the abbreviations used in the output.\n`;
}

export const CABECALHO_DO_MEMCHECK = (P: string, comando: string) =>
  `${P} Memcheck, a memory error detector\n${P} Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.\n${P} Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info\n${P} Command: ${comando}\n${P} \n`;
export const CABECALHO_DO_DHAT = (P: string, comando: string) =>
  `${P} DHAT, a dynamic heap analysis tool\n${P} Copyright (C) 2010-2018, and GNU GPL'd, by Mozilla Foundation\n${P} Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info\n${P} Command: ${comando}\n${P} \n`;
