import type { Expr, Stmt, Funcao, VarDecl } from './cSintaxe';
import type { Simbolo } from './cAnalisador';
import { NATIVAS } from './cAnalisador';
import { type TipoC, INT, DOUBLE, tamanho, alinhamento, decair, comum, promover, ehInteiro, ehReal, semSinal, ehAritmetico } from './cTipos';
import { Memoria, Sinal, type Bloco, type Regiao, BASE_CODIGO } from './cMemoria';
import { formatar, lerFormato, type Argumento } from './cFormatos';

/**
 * O processo rodando: a árvore anotada pelo analisador, executada sobre a
 * memória de bytes de `cMemoria.ts`. Cada variável mora num endereço, e é
 * isso que faz o ponteiro existir de verdade — `&x` é um número, `*p` lê os
 * bytes que estão lá, e o arranjo que passa do fim escreve na variável do
 * lado, como no computador do clube.
 *
 * A saída tem o buffer da glibc: no terminal ela sai a cada fim de linha; num
 * cano, só quando enche ou quando o programa termina. É por isso que o
 * programa que cai com falha de segmentação às vezes não mostra nada do que
 * já tinha "escrito": estava no buffer, e o buffer morre com o processo.
 *
 * O que não se imita: o `long` mora num número do JavaScript, que guarda 53
 * bits, e a memória que ninguém iniciou começa zerada, e não com o lixo que
 * a pilha tinha antes.
 */

export interface OpcoesDaExecucao {
  entrada?: string;
  saidaEhTerminal?: boolean;
  entradaEhTerminal?: boolean;
  valgrind?: boolean;
  leakCheckFull?: boolean;
  limiteDePassos?: number;
  comando?: string;
  pid?: number;
}

export interface PedacoDaSaida { canal: 'out' | 'err'; texto: string }

export interface ResultadoDaExecucao {
  pedacos: PedacoDaSaida[];
  saida: string;
  erro: string;
  codigo: number;
  sinal?: Sinal['nome'];
  /** A linha que o bash escreve quando o processo morre de sinal. */
  mensagemDoShell?: string;
  limite?: boolean;
  /** Quantos blocos o próprio programa pediu — sem os da glibc, para o teclado e a tela. */
  blocosPedidos: number;
}

/** O texto do `%s` do printf, lido de dentro da glibc. */
const PRINTF_S = 'printf %s';
const QUADROS_DO_PRINTF_S = [
  'strlen (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)',
  '__printf_buffer (vfprintf-process-arg.c:435)',
  '__vfprintf_internal (vfprintf-internal.c:1544)',
  'printf (printf.c:33)',
];

/** Os bytes da pilha acima do quadro do main: o que o sistema empilhou antes dele. */
const ACIMA_DO_MAIN = 0x200;

export class LimiteDePassos extends Error {}

/**
 * Quantas chamadas encaixadas cabem na pilha do simulador. A de verdade tem
 * 8 MB e cabe umas cento e setenta mil chamadas de uma função pequena; aqui
 * cada chamada de C gasta vários quadros da pilha do JavaScript, que estoura
 * perto de quatrocentas no Node e varia de navegador para navegador. O limite
 * fica abaixo de todos, para a queda ser a mesma em qualquer lugar: a
 * recursão infinita cai igual, com "Segmentation fault", e a lição é a queda,
 * e não em que chamada ela acontece. Recursão legítima mais funda que isso
 * cai aqui e não cairia lá, e é limite declarado do simulador.
 */
export const PROFUNDIDADE_MAXIMA = 250;
class Saiu extends Error { constructor(public codigo: number) { super('exit'); } }

type Fluxo = 0 | 1 | 2 | 3; // normal, break, continue, return
const NORMAL = 0, BREAK = 1, CONTINUE = 2, RETURN = 3;

interface Quadro { funcao: Funcao; enderecos: Map<number, number>; lugar: { arq: string; lin: number }; retorno: number; slotDoRetorno: number }

export interface ProgramaC {
  funcoes: Map<string, Funcao>;
  globais: { v: VarDecl; arq: string }[];
}

const dec = new TextDecoder();

/** Onde moram o `stdin`, o `stdout` e o `stderr` da glibc: só se compara, ninguém lê dentro. */
const ARQUIVOS_PADRAO = { stdin: 0x7ffff7e1aaa0, stdout: 0x7ffff7e1b780, stderr: 0x7ffff7e1b6a0 };

export function executarC(prog: ProgramaC, op: OpcoesDaExecucao = {}): ResultadoDaExecucao {
  return new Processo(prog, op).rodar();
}

class Processo {
  mem: Memoria;
  dv = new Map<Regiao, DataView>();
  pilha: Quadro[] = [];
  sp: number;
  temp: number;
  passos = 0;
  limite: number;
  globais = new Map<string, number>();
  strs = new WeakMap<Expr, number>();
  funcPorEndereco = new Map<number, Funcao>();
  enderecoDaFunc = new Map<string, number>();
  entrada: Uint8Array;
  posEntrada = 0;
  pedacos: { canal: 'out' | 'err'; bytes: number[] }[] = [];
  bufSaida: number[] = [];
  saidaUsada = false;
  entradaUsada = false;
  errosVg = new Map<string, number>();
  ordemVg: string[] = [];
  pid: number;
  rand = 1;
  terminal: boolean;

  constructor(public prog: ProgramaC, public op: OpcoesDaExecucao) {
    this.mem = new Memoria(!!op.valgrind);
    /* Acima do quadro do main mora o que o sistema pôs antes dele — o
       endereço de volta, os quadros do __libc_start_main, os argumentos e o
       ambiente. Começar o main colado no topo faria o primeiro índice além
       de um vetor local derrubar o programa, que no Linux de verdade lê lixo
       e segue: o laço que passa um do fim é o erro mais comum de C, e ele
       não costuma cair. */
    this.sp = this.mem.pilha.base + this.mem.pilha.bytes.length - ACIMA_DO_MAIN;
    this.temp = this.mem.pilha.base + 1024 * 1024;
    this.limite = op.limiteDePassos ?? 5_000_000;
    this.entrada = new TextEncoder().encode(op.entrada ?? '');
    this.pid = op.pid ?? 4242;
    this.terminal = op.saidaEhTerminal ?? true;
  }

  // ---------- saída ----------
  escreverSaida(bytes: number[]): void {
    if (!this.saidaUsada) { this.saidaUsada = true; this.alocarInterno(this.terminal ? 1024 : 4096); }
    for (const b of bytes) {
      this.bufSaida.push(b);
      if (this.terminal && b === 10) this.descarregar();
    }
    if (!this.terminal && this.bufSaida.length >= 4096) this.descarregar();
    if (this.terminal && this.bufSaida.length >= 1024) this.descarregar();
  }
  descarregar(): void {
    if (this.bufSaida.length) { this.pedacos.push({ canal: 'out', bytes: this.bufSaida }); this.bufSaida = []; }
  }
  escreverErro(texto: string): void {
    this.pedacos.push({ canal: 'err', bytes: [...new TextEncoder().encode(texto)] });
  }
  alocarInterno(tam: number): void {
    const end = this.mem.malloc(tam, [], 'malloc', true);
    const b = this.mem.vivo(end);
    if (b) b.interno = true;
  }

  /** A falha, com a pilha de agora, que o Valgrind escreve depois que tudo desmontou. */
  sinal(nome: Sinal['nome'], end = 0, msg = '', nativa?: string): Sinal {
    const s = new Sinal(nome, end, msg);
    s.pilha = this.pilhaDoValgrind(nativa);
    return s;
  }

  // ---------- memória ----------
  view(r: Regiao): DataView {
    let v = this.dv.get(r);
    if (!v) { v = new DataView(r.bytes.buffer); this.dv.set(r, v); }
    return v;
  }

  acessar(end: number, tam: number, escrita: boolean, nativa?: string): { r: Regiao; o: number } {
    const r = this.mem.regiao(end, tam);
    if (this.op.valgrind && (!r || r.nome === 'heap')) {
      const ok = r && this.mem.blocos.some(b => !b.livre && end >= b.endereco && end + tam <= b.endereco + b.tamanho);
      if (!ok) {
        this.erroDeAcesso(end, tam, escrita, nativa);
        if (!r) throw this.sinal('SIGSEGV', end, '', nativa);
      }
    }
    if (!r) throw this.sinal('SIGSEGV', end, '', nativa);
    if (escrita && r.somenteLeitura) {
      if (this.op.valgrind) this.erroDeAcessoEmTexto(end, tam, nativa);
      throw this.sinal('SIGSEGV', end, 'Bad permissions for mapped region', nativa);
    }
    return { r, o: end - r.base };
  }

  ler(t: TipoC, end: number, nativa?: string): number {
    const tam = t.k === 'struct' || t.k === 'array' ? 1 : tamanho(t);
    const { r, o } = this.acessar(end, tam, false, nativa);
    const v = this.view(r);
    switch (t.k) {
      case 'int':
        switch (tam) {
          case 1: return t.nome === 'char' || t.nome === 'signed char' ? v.getInt8(o) : v.getUint8(o);
          case 2: return semSinal(t) ? v.getUint16(o, true) : v.getInt16(o, true);
          case 4: return semSinal(t) ? v.getUint32(o, true) : v.getInt32(o, true);
          default: return Number(semSinal(t) ? v.getBigUint64(o, true) : v.getBigInt64(o, true));
        }
      case 'float': return v.getFloat32(o, true);
      case 'double': return v.getFloat64(o, true);
      case 'ptr': return Number(v.getBigUint64(o, true));
      default: return end;
    }
  }

  escrever(t: TipoC, end: number, valor: number, nativa?: string): void {
    if (t.k === 'struct' || t.k === 'array') { this.copiar(end, valor, tamanho(t)); return; }
    const tam = tamanho(t);
    const { r, o } = this.acessar(end, tam, true, nativa);
    const v = this.view(r);
    const x = converter(valor, t);
    switch (t.k) {
      case 'int':
        if (tam === 1) v.setUint8(o, x & 255);
        else if (tam === 2) v.setUint16(o, x & 0xffff, true);
        else if (tam === 4) v.setUint32(o, x >>> 0, true);
        else v.setBigUint64(o, BigInt.asUintN(64, BigInt(Math.trunc(x))), true);
        return;
      case 'float': v.setFloat32(o, x, true); return;
      case 'double': v.setFloat64(o, x, true); return;
      case 'ptr': v.setBigUint64(o, BigInt.asUintN(64, BigInt(Math.trunc(x))), true); return;
    }
  }

  byte(end: number, nativa?: string): number {
    const { r, o } = this.acessar(end, 1, false, nativa);
    return r.bytes[o];
  }
  porByte(end: number, b: number, nativa?: string): void {
    const { r, o } = this.acessar(end, 1, true, nativa);
    r.bytes[o] = b & 255;
  }
  copiar(dest: number, orig: number, n: number, nativa?: string): void {
    const tmp: number[] = [];
    for (let i = 0; i < n; i++) tmp.push(this.byte(orig + i, nativa));
    for (let i = 0; i < n; i++) this.porByte(dest + i, tmp[i], nativa);
  }
  /** O texto de C até o zero, como bytes de um só caractere cada. */
  textoC(end: number, nativa?: string, max = Infinity): string {
    if (end === 0) throw this.sinal('SIGSEGV', 0);
    let s = '';
    for (let i = 0; i < max; i++) {
      const b = this.byte(end + i, nativa);
      if (b === 0) break;
      s += String.fromCharCode(b);
    }
    return s;
  }

  // ---------- Valgrind ----------
  pilhaDoValgrind(nativa?: string): string[] {
    const r: string[] = [];
    /* O %s do printf mede o texto com o strlen que o Valgrind põe no lugar do
       da glibc, de dentro dos quadros do printf: é onde o texto ruim cai. */
    if (nativa === PRINTF_S) r.push(...QUADROS_DO_PRINTF_S);
    else if (nativa) r.push(`${nativa} (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)`);
    for (let i = this.pilha.length - 1; i >= 0; i--) {
      const q = this.pilha[i];
      r.push(`${q.funcao.nome} (${q.lugar.arq}:${q.lugar.lin})`);
    }
    return r;
  }

  enderecoFalso(linha: string): string {
    if (linha.startsWith('malloc ') || linha.startsWith('calloc ') || linha.startsWith('realloc ')) return { malloc: '0x4846828', calloc: '0x484D8A3', realloc: '0x484DB0F' }[linha.split(' ')[0]]!;
    if (linha.startsWith('free ')) return '0x484988F';
    let h = 0;
    for (const c of linha) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return '0x' + (0x109000 + (h % 0xfff)).toString(16).toUpperCase();
  }

  linhasDaPilha(pilha: string[]): string {
    return pilha.map((l, i) => `==${this.pid}==    ${i ? 'by' : 'at'} ${this.enderecoFalso(l)}: ${l}\n`).join('');
  }

  registrarVg(chave: string, texto: string): void {
    const n = this.errosVg.get(chave) ?? 0;
    this.errosVg.set(chave, n + 1);
    if (n === 0) { this.ordemVg.push(chave); this.escreverErro(texto); }
  }

  descreverEndereco(end: number): string {
    const P = `==${this.pid}==`;
    const b = this.mem.blocoDe(end) ?? this.blocoVizinho(end);
    if (!b) {
      const r = this.mem.regiao(end, 1);
      if (r?.nome === 'pilha') return `${P}  Address 0x${end.toString(16)} is on thread 1's stack\n`;
      return `${P}  Address 0x${end.toString(16)} is not stack'd, malloc'd or (recently) free'd\n`;
    }
    const hex = `0x${end.toString(16)}`;
    let rel: string;
    if (end < b.endereco) rel = `${b.endereco - end} bytes before`;
    else if (end >= b.endereco + b.tamanho) rel = `${end - (b.endereco + b.tamanho)} bytes after`;
    else rel = `${end - b.endereco} bytes inside`;
    const quem = b.quem ?? 'malloc';
    if (b.livre) {
      return `${P}  Address ${hex} is ${rel} a block of size ${b.tamanho} free'd\n` + this.linhasDaPilha(['free (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)', ...(b.pilhaDoFree ?? [])]) + `${P}  Block was alloc'd at\n` + this.linhasDaPilha([`${quem} (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)`, ...b.pilhaDoMalloc]);
    }
    return `${P}  Address ${hex} is ${rel} a block of size ${b.tamanho} alloc'd\n` + this.linhasDaPilha([`${quem} (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)`, ...b.pilhaDoMalloc]);
  }

  blocoVizinho(end: number): Bloco | undefined {
    let melhor: Bloco | undefined, dist = Infinity;
    for (const b of this.mem.blocos) {
      if (b.interno) continue;
      const d = end < b.endereco ? b.endereco - end : end - (b.endereco + b.tamanho) + 1;
      if (d >= 0 && d <= 32 && d < dist && (!b.livre || true)) { dist = d; melhor = b; }
    }
    return melhor;
  }

  erroDeAcesso(end: number, tam: number, escrita: boolean, nativa?: string): void {
    const P = `==${this.pid}==`;
    const pilha = this.pilhaDoValgrind(nativa);
    const cab = `${P} Invalid ${escrita ? 'write' : 'read'} of size ${tam}\n`;
    const texto = cab + this.linhasDaPilha(pilha) + this.descreverEndereco(end) + `${P} \n`;
    this.registrarVg(`acesso|${escrita}|${tam}|${pilha.join('|')}`, texto);
  }

  erroDeAcessoEmTexto(end: number, tam: number, nativa?: string): void {
    void end; void tam; void nativa;
  }

  // ---------- execução ----------
  passo(): void {
    if (++this.passos > this.limite) throw new LimiteDePassos();
  }

  rodar(): ResultadoDaExecucao {
    let codigo = 0;
    let sinal: Sinal | undefined;
    let limite = false;
    if (this.op.valgrind) {
      const P = `==${this.pid}==`;
      this.escreverErro(`${P} Memcheck, a memory error detector\n${P} Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.\n${P} Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info\n${P} Command: ${this.op.comando ?? './programa'}\n${P} \n`);
    }
    try {
      this.iniciarGlobais();
      const main = this.prog.funcoes.get('main');
      if (!main) throw new Error('sem main');
      const r = this.chamar(main, []);
      codigo = r & 255;
      this.descarregar();
      this.liberarInternos();
    } catch (e) {
      if (e instanceof Saiu) { codigo = e.codigo & 255; this.descarregar(); this.liberarInternos(); }
      else if (e instanceof RangeError) { sinal = this.sinal('SIGSEGV'); sinal.estouroDePilha = true; }
      else if (e instanceof Sinal) sinal = e;
      else if (e instanceof LimiteDePassos) { limite = true; this.descarregar(); }
      else throw e;
    }
    if (sinal) {
      if (this.op.valgrind) this.morteNoValgrind(sinal);
      else if (sinal.nome === 'SIGABRT' && sinal.mensagem) this.escreverErro(sinal.mensagem + '\n');
    }
    if (this.op.valgrind && !limite) this.resumoDoValgrind();
    const pedacos = this.pedacos.map(p => ({ canal: p.canal, texto: dec.decode(new Uint8Array(p.bytes)) }));
    const juntar = (c: 'out' | 'err') => pedacos.filter(p => p.canal === c).map(p => p.texto).join('');
    const blocosPedidos = this.mem.blocos.filter(b => !b.interno).length;
    const res: ResultadoDaExecucao = { pedacos, saida: juntar('out'), erro: juntar('err'), codigo, limite, blocosPedidos };
    if (sinal) {
      const num = { SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[sinal.nome];
      res.sinal = sinal.nome;
      res.codigo = 128 + num;
      res.mensagemDoShell = { SIGSEGV: 'Segmentation fault (core dumped)', SIGABRT: 'Aborted (core dumped)', SIGFPE: 'Floating point exception (core dumped)' }[sinal.nome];
    }
    return res;
  }

  /** A glibc devolve os buffers da saída e da entrada quando o processo termina direito. */
  liberarInternos(): void {
    for (const b of this.mem.blocos) if (b.interno && !b.livre) { b.livre = true; this.mem.frees++; }
  }

  morteNoValgrind(s: Sinal): void {
    const P = `==${this.pid}==`;
    const num = { SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[s.nome];
    const estouro = `${P} Stack overflow in thread #1: can't grow stack to 0x1ffe801000\n`;
    let t = s.estouroDePilha ? `${estouro}${P} \n` : `${P} \n`;
    t += `${P} Process terminating with default action of signal ${num} (${s.nome})\n`;
    if (s.nome === 'SIGSEGV') {
      t += `${P}  ${s.mensagem || 'Access not within mapped region'} at address 0x${s.endereco.toString(16).toUpperCase()}\n`;
      if (s.estouroDePilha) t += estouro;
      t += this.linhasDaPilha(s.estouroDePilha ? s.pilha.slice(0, 1) : s.pilha);
      if (!s.mensagem) {
        t += `${P}  If you believe this happened as a result of a stack\n${P}  overflow in your program's main thread (unlikely but\n${P}  possible), you can try to increase the size of the\n${P}  main thread stack using the --main-stacksize= flag.\n${P}  The main thread stack size used in this run was 8388608.\n`;
      }
    } else if (s.nome === 'SIGFPE') {
      t += `${P}  Integer divide by zero at address 0x1002B5D3B3\n` + this.linhasDaPilha(s.pilha);
    } else {
      t += this.linhasDaPilha(s.pilha);
    }
    this.escreverErro(t);
  }

  resumoDoValgrind(): void {
    const P = `==${this.pid}==`;
    const vivos = this.mem.blocos.filter(b => !b.livre);
    const total = this.mem.bytesAlocados;
    const allocs = this.mem.allocs;
    const frees = this.mem.frees;
    const bytesVivos = vivos.reduce((s, b) => s + b.tamanho, 0);
    let t = `${P} \n${P} HEAP SUMMARY:\n${P}     in use at exit: ${milhar(bytesVivos)} bytes in ${milhar(vivos.length)} blocks\n${P}   total heap usage: ${milhar(allocs)} allocs, ${milhar(frees)} frees, ${milhar(total)} bytes allocated\n${P} \n`;
    if (!vivos.length) {
      t += `${P} All heap blocks were freed -- no leaks are possible\n${P} \n`;
    } else {
      const cls = this.classificarVazamentos(vivos);
      if (this.op.leakCheckFull) {
        type Reg = { tipo: 'definitely' | 'indirectly' | 'possibly' | 'still'; pilha: string[]; blocos: Bloco[]; indiretos: number };
        const regs = new Map<string, Reg>();
        for (const b of vivos) {
          const tipo = cls.get(b)!;
          const pilha = [`${b.quem ?? 'malloc'} (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)`, ...b.pilhaDoMalloc];
          const k = tipo + '|' + pilha.join('|');
          const r = regs.get(k) ?? { tipo, pilha, blocos: [], indiretos: 0 };
          r.blocos.push(b);
          if (tipo === 'definitely') r.indiretos += this.indiretosDe(b, cls);
          regs.set(k, r);
        }
        const lista = [...regs.values()].sort((a, b) => (sz(a) - sz(b)) || (a.blocos.length - b.blocos.length));
        function sz(r: Reg) { return r.blocos.reduce((s, b) => s + b.tamanho, 0) + r.indiretos; }
        const nomeT = { definitely: 'definitely lost', indirectly: 'indirectly lost', possibly: 'possibly lost', still: 'still reachable' };
        lista.forEach((r, i) => {
          if (r.tipo !== 'definitely' && r.tipo !== 'possibly') return;
          const diretos = r.blocos.reduce((s, b) => s + b.tamanho, 0);
          const tam = r.indiretos ? `${milhar(diretos + r.indiretos)} (${milhar(diretos)} direct, ${milhar(r.indiretos)} indirect) bytes` : `${milhar(diretos)} bytes`;
          t += `${P} ${tam} in ${milhar(r.blocos.length)} blocks are ${nomeT[r.tipo]} in loss record ${i + 1} of ${lista.length}\n` + this.linhasDaPilha(r.pilha) + `${P} \n`;
          this.errosVg.set('vazamento|' + i, 1);
        });
      }
      const soma = (k: string) => { const bs = vivos.filter(b => cls.get(b) === k); return `${milhar(bs.reduce((s, b) => s + b.tamanho, 0))} bytes in ${milhar(bs.length)} blocks`; };
      t += `${P} LEAK SUMMARY:\n${P}    definitely lost: ${soma('definitely')}\n${P}    indirectly lost: ${soma('indirectly')}\n${P}      possibly lost: ${soma('possibly')}\n${P}    still reachable: ${soma('still')}\n${P}         suppressed: 0 bytes in 0 blocks\n`;
      if (vivos.some(b => cls.get(b) === 'still')) t += `${P} Reachable blocks (those to which a pointer was found) are not shown.\n${P} To see them, rerun with: --leak-check=full --show-leak-kinds=all\n`;
      if (!this.op.leakCheckFull) t += `${P} Rerun with --leak-check=full to see details of leaked memory\n`;
      t += `${P} \n`;
    }
    let erros = 0;
    for (const v of this.errosVg.values()) erros += v;
    const contextos = this.errosVg.size;
    t += `${P} For lists of detected and suppressed errors, rerun with: -s\n${P} ERROR SUMMARY: ${milhar(erros)} errors from ${milhar(contextos)} contexts (suppressed: 0 from 0)\n`;
    this.escreverErro(t);
  }

  /** Quem ainda alcança cada bloco no fim: as globais alcançam, a pilha já foi embora. */
  classificarVazamentos(todos: Bloco[]): Map<Bloco, 'definitely' | 'indirectly' | 'possibly' | 'still'> {
    const r = new Map<Bloco, 'definitely' | 'indirectly' | 'possibly' | 'still'>();
    const vivos = todos.filter(b => !b.interno);
    const aponta = (de: { base: number; bytes: Uint8Array; ini: number; fim: number }) => {
      const achados: { b: Bloco; inicio: boolean }[] = [];
      const dv = new DataView(de.bytes.buffer);
      for (let o = Math.ceil(de.ini / 8) * 8; o + 8 <= de.fim; o += 8) {
        const v = Number(dv.getBigUint64(o, true));
        if (!v) continue;
        for (const b of vivos) {
          if (v === b.endereco) achados.push({ b, inicio: true });
          else if (v > b.endereco && v < b.endereco + b.tamanho) achados.push({ b, inicio: false });
        }
      }
      return achados;
    };
    const conteudo = (b: Bloco) => ({ base: this.mem.heap.base, bytes: this.mem.heap.bytes, ini: b.endereco - this.mem.heap.base, fim: b.endereco - this.mem.heap.base + b.tamanho });
    const alcancados = new Map<Bloco, boolean>();
    const fila: Bloco[] = [];
    for (const a of aponta({ base: this.mem.dados.base, bytes: this.mem.dados.bytes, ini: 0, fim: this.mem.usoDosDados })) {
      if (!alcancados.has(a.b) || (a.inicio && !alcancados.get(a.b))) { alcancados.set(a.b, a.inicio || !!alcancados.get(a.b)); fila.push(a.b); }
    }
    while (fila.length) {
      const b = fila.shift()!;
      for (const a of aponta(conteudo(b))) {
        if (!alcancados.has(a.b)) { alcancados.set(a.b, a.inicio && alcancados.get(b)!); fila.push(a.b); }
      }
    }
    for (const b of todos) if (b.interno) r.set(b, 'still');
    for (const b of vivos) if (alcancados.has(b)) r.set(b, alcancados.get(b) ? 'still' : 'possibly');
    // os que não se alcançam: indiretos se outro perdido aponta para eles
    const perdidos = vivos.filter(b => !alcancados.has(b));
    const apontadoPorPerdido = new Set<Bloco>();
    for (const b of perdidos) for (const a of aponta(conteudo(b))) if (a.b !== b && !alcancados.has(a.b)) apontadoPorPerdido.add(a.b);
    for (const b of perdidos) r.set(b, apontadoPorPerdido.has(b) ? 'indirectly' : 'definitely');
    // ciclo sem raiz: o primeiro do ciclo fica direto
    for (const b of perdidos) {
      if (r.get(b) !== 'indirectly') continue;
      const visto = new Set<Bloco>([b]);
      const fila2 = [b];
      let temRaiz = false;
      while (fila2.length) {
        const x = fila2.shift()!;
        for (const y of perdidos) {
          if (visto.has(y)) continue;
          if (aponta(conteudo(y)).some(a => a.b === x)) { if (r.get(y) === 'definitely') temRaiz = true; visto.add(y); fila2.push(y); }
        }
      }
      if (!temRaiz) r.set(b, 'definitely');
    }
    return r;
  }

  indiretosDe(raiz: Bloco, cls: Map<Bloco, string>): number {
    const visto = new Set<Bloco>([raiz]);
    const fila = [raiz];
    let soma = 0;
    while (fila.length) {
      const b = fila.shift()!;
      const dv = new DataView(this.mem.heap.bytes.buffer);
      const ini = b.endereco - this.mem.heap.base;
      for (let o = Math.ceil(ini / 8) * 8; o + 8 <= ini + b.tamanho; o += 8) {
        const v = Number(dv.getBigUint64(o, true));
        const alvo = this.mem.blocos.find(x => !x.livre && !x.interno && v >= x.endereco && v < x.endereco + Math.max(1, x.tamanho));
        if (alvo && !visto.has(alvo) && cls.get(alvo) === 'indirectly') { visto.add(alvo); soma += alvo.tamanho; fila.push(alvo); }
      }
    }
    return soma;
  }

  iniciarGlobais(): void {
    let i = 0;
    for (const f of this.prog.funcoes.values()) {
      const end = BASE_CODIGO + 0x149 + 0x30 * i++;
      this.funcPorEndereco.set(end, f);
      this.enderecoDaFunc.set(f.nome, end);
    }
    for (const [nome, valor] of Object.entries(ARQUIVOS_PADRAO)) {
      const end = this.mem.reservarDados(8, 8);
      this.globais.set(nome, end);
      this.escrever({ k: 'ptr', alvo: { k: 'void' } }, end, valor);
    }
    for (const { v } of this.prog.globais) {
      const end = this.mem.reservarDados(tamanho(v.tipo), alinhamento(v.tipo));
      this.globais.set(v.nome, end);
    }
    this.mem.fecharDados();
    for (const { v } of this.prog.globais) {
      if (v.init) this.inicializar(v.tipo, this.globais.get(v.nome)!, v.init);
    }
  }

  inicializar(t: TipoC, end: number, init: Expr): void {
    if (init.k === 'lista') {
      if (t.k === 'array') init.itens.forEach((it, i) => this.inicializar(t.elem, end + i * tamanho(t.elem), it));
      else if (t.k === 'struct' && t.def.campos) init.itens.forEach((it, i) => { const c = t.def.campos![i]; if (c) this.inicializar(c.tipo, end + c.desloc, it); });
      else if (init.itens[0]) this.inicializar(t, end, init.itens[0]);
      return;
    }
    if (t.k === 'array' && init.k === 'str') {
      const n = t.n ?? init.bytes.length + 1;
      for (let i = 0; i < n; i++) this.porByte(end + i, init.bytes[i] ?? 0);
      return;
    }
    if (t.k === 'struct') { this.copiar(end, this.valor(init), tamanho(t)); return; }
    this.escrever(t, end, this.converterPara(this.valor(init), init.tipo!, t));
  }

  chamar(f: Funcao, args: number[], slotDoRetorno = 0): number {
    const q: Quadro = { funcao: f, enderecos: new Map(), lugar: { arq: f.arq, lin: f.p.lin }, retorno: 0, slotDoRetorno };
    if (this.pilha.length >= PROFUNDIDADE_MAXIMA) {
      // a pilha estoura na entrada da função, na linha em que ela é declarada
      this.pilha.push(q);
      const s = this.sinal('SIGSEGV', this.sp - 8);
      this.pilha.pop();
      s.estouroDePilha = true;
      throw s;
    }
    const spAntes = this.sp;
    this.pilha.push(q);
    try {
      f.params.forEach((pd, i) => {
        const s = (pd as typeof pd & { sim?: Simbolo }).sim;
        const t = f.tipo.params[i];
        const end = this.empilhar(tamanho(t), alinhamento(t));
        if (s?.k === 'local') q.enderecos.set(s.id, end);
        if (t.k === 'struct') this.copiar(end, args[i], tamanho(t));
        else this.escrever(t, end, args[i]);
      });
      this.bloco(f.corpo.corpo);
      return q.retorno;
    } finally {
      this.pilha.pop();
      this.sp = spAntes;
    }
  }

  empilhar(tam: number, alin: number): number {
    this.sp -= Math.max(tam, 1);
    this.sp = Math.floor(this.sp / Math.max(alin, 1)) * Math.max(alin, 1);
    if (this.sp < this.mem.pilha.base + 2 * 1024 * 1024) throw this.sinal('SIGSEGV', this.sp);
    return this.sp;
  }

  reservarTemp(tam: number): number {
    const end = this.temp;
    this.temp += Math.ceil(Math.max(tam, 1) / 16) * 16;
    return end;
  }

  get quadro(): Quadro { return this.pilha[this.pilha.length - 1]; }

  bloco(corpo: Stmt[]): Fluxo {
    const sp = this.sp;
    try {
      for (let i = 0; i < corpo.length; i++) {
        const r = this.comando(corpo[i], corpo, i);
        if (r !== NORMAL) return r;
      }
      return NORMAL;
    } finally { this.sp = sp; }
  }

  comando(s: Stmt, irmaos?: Stmt[], indice?: number): Fluxo {
    this.passo();
    this.quadro.lugar = { arq: s.p.arq, lin: s.p.lin };
    const temp = this.temp;
    try {
      switch (s.k) {
        case 'decl':
          for (const v of s.vars) {
            const sim = (v as VarDecl & { sim?: Simbolo }).sim!;
            if (sim.k !== 'local') continue;
            if (v.estatica) {
              const chave = `${this.quadro.funcao.nome}::${sim.id}`;
              let end = this.globais.get(chave);
              if (end === undefined) {
                end = this.mem.reservarDados(tamanho(v.tipo), alinhamento(v.tipo));
                this.globais.set(chave, end);
                if (v.init) this.inicializar(v.tipo, end, v.init);
              }
              this.quadro.enderecos.set(sim.id, end);
              continue;
            }
            const end = this.empilhar(tamanho(v.tipo), alinhamento(v.tipo));
            this.quadro.enderecos.set(sim.id, end);
            if (v.init) {
              if (v.init.k === 'lista' || (v.tipo.k === 'array' && v.init.k === 'str')) {
                for (let i = 0; i < tamanho(v.tipo); i++) this.porByte(end + i, 0);
              }
              this.quadro.lugar = { arq: v.p.arq, lin: v.init.ini.lin };
              this.inicializar(v.tipo, end, v.init);
            }
          }
          return NORMAL;
        case 'expr': this.valor(s.e); return NORMAL;
        case 'if': return this.verdade(s.c) ? this.comandoIsolado(s.entao) : s.senao ? this.comandoIsolado(s.senao) : NORMAL;
        case 'while':
          while (this.verdade(s.c)) {
            const r = this.comandoIsolado(s.corpo);
            if (r === BREAK) break;
            if (r === RETURN) return r;
          }
          return NORMAL;
        case 'do':
          do {
            const r = this.comandoIsolado(s.corpo);
            if (r === BREAK) break;
            if (r === RETURN) return r;
            this.quadro.lugar = { arq: s.c.ini.arq, lin: s.c.ini.lin };
          } while (this.verdade(s.c));
          return NORMAL;
        case 'for': {
          const sp = this.sp;
          try {
            if (s.ini) this.comando(s.ini);
            for (;;) {
              if (s.c) { this.quadro.lugar = { arq: s.c.ini.arq, lin: s.c.ini.lin }; if (!this.verdade(s.c)) break; }
              const r = this.comandoIsolado(s.corpo);
              if (r === BREAK) break;
              if (r === RETURN) return r;
              if (s.passo) { this.quadro.lugar = { arq: s.passo.ini.arq, lin: s.passo.ini.lin }; this.valor(s.passo); }
              this.passo();
            }
          } finally { this.sp = sp; }
          return NORMAL;
        }
        case 'switch': return this.escolha(s);
        case 'case': case 'default': return this.comando(s.s);
        case 'break': return BREAK;
        case 'continue': return CONTINUE;
        case 'return': {
          const q = this.quadro;
          if (s.e) {
            const v = this.valor(s.e);
            const rt = q.funcao.tipo.ret;
            if (rt.k === 'struct') { this.copiar(q.slotDoRetorno, v, tamanho(rt)); q.retorno = q.slotDoRetorno; }
            else if (rt.k !== 'void') q.retorno = this.converterPara(v, s.e.tipo!, rt);
          }
          return RETURN;
        }
        case 'bloco': return this.bloco(s.corpo);
        default: return NORMAL;
      }
    } finally {
      if (s.k !== 'return') this.temp = temp;
      void irmaos; void indice;
    }
  }

  comandoIsolado(s: Stmt): Fluxo {
    if (s.k === 'bloco') return this.bloco(s.corpo);
    const sp = this.sp;
    try { return this.comando(s); } finally { this.sp = sp; }
  }

  escolha(s: Extract<Stmt, { k: 'switch' }>): Fluxo {
    const v = this.valor(s.c);
    const corpo = s.corpo.k === 'bloco' ? s.corpo.corpo : [s.corpo];
    let ini = -1;
    const casa = (x: Stmt): boolean => x.k === 'case' && this.valor(x.v) === v;
    for (let i = 0; i < corpo.length && ini < 0; i++) {
      let x: Stmt = corpo[i];
      while (x.k === 'case' || x.k === 'default') { if (casa(x)) { ini = i; break; } x = x.s; }
    }
    if (ini < 0) ini = corpo.findIndex(function temDefault(x: Stmt): boolean { return x.k === 'default' || (x.k === 'case' && temDefault(x.s)); });
    if (ini < 0) return NORMAL;
    const sp = this.sp;
    try {
      for (let i = ini; i < corpo.length; i++) {
        const r = this.comando(corpo[i]);
        if (r === BREAK) return NORMAL;
        if (r !== NORMAL) return r;
      }
    } finally { this.sp = sp; }
    return NORMAL;
  }

  verdade(e: Expr): boolean {
    return this.valor(e) !== 0;
  }

  // ---------- expressões ----------
  endereco(e: Expr): number {
    switch (e.k) {
      case 'id': {
        const s = (e as Expr & { sim?: Simbolo }).sim;
        if (!s) throw new Error(`nome sem símbolo: ${e.nome}`);
        if (s.k === 'local') {
          for (let i = this.pilha.length - 1; i >= 0; i--) {
            const end = this.pilha[i].enderecos.get(s.id);
            if (end !== undefined) return end;
            break;
          }
          throw new Error(`variável sem endereço: ${s.nome}`);
        }
        if (s.k === 'func') return this.enderecoDaFunc.get(s.nome) ?? 0;
        const g = this.globais.get(s.nome);
        if (g === undefined) throw new Error(`global sem endereço: ${s.nome}`);
        return g;
      }
      case 'un':
        if (e.op === '*') return this.valor(e.a);
        break;
      case 'idx': {
        const a = decair(e.a.tipo!), i = decair(e.i.tipo!);
        if (a.k === 'ptr') return this.valor(e.a) + this.valor(e.i) * tamanho(a.alvo);
        if (i.k === 'ptr') return this.valor(e.i) + this.valor(e.a) * tamanho(i.alvo);
        break;
      }
      case 'membro': {
        const base = e.seta ? this.valor(e.a) : this.endereco(e.a);
        const st = e.seta ? (decair(e.a.tipo!) as Extract<TipoC, { k: 'ptr' }>).alvo : e.a.tipo!;
        if (st.k !== 'struct') break;
        const c = st.def.campos!.find(x => x.nome === e.nome)!;
        return base + c.desloc;
      }
      case 'str': return this.literal(e);
      case 'call': return this.valor(e);
    }
    return this.valor(e);
  }

  literal(e: Extract<Expr, { k: 'str' }>): number {
    let end = this.strs.get(e);
    if (end === undefined) { end = this.mem.reservarTexto([...e.bytes, 0]); this.strs.set(e, end); }
    return end;
  }

  /** O valor de uma expressão: arranjo e struct valem o endereço deles. */
  valor(e: Expr): number {
    switch (e.k) {
      case 'num': case 'real': return e.v;
      case 'str': return this.literal(e);
      case 'id': {
        const s = (e as Expr & { sim?: Simbolo }).sim;
        if (s?.k === 'func') return this.enderecoDaFunc.get(s.nome) ?? 0;
        const t = e.tipo!;
        const end = this.endereco(e);
        if (t.k === 'array' || t.k === 'struct' || t.k === 'func') return end;
        return this.ler(t, end);
      }
      case 'un': return this.unario(e);
      case 'pos': {
        const t = e.a.tipo!;
        const end = this.endereco(e.a);
        const v = this.ler(t, end);
        const d = t.k === 'ptr' ? tamanho(t.alvo) : 1;
        this.escrever(t, end, e.op === '++' ? v + d : v - d);
        return v;
      }
      case 'bin': return this.binario(e);
      case 'atrib': return this.atribuicao(e);
      case 'cond': {
        const t = e.tipo!;
        const r = this.verdade(e.c) ? e.a : e.b;
        return ehAritmetico(t) ? this.converterPara(this.valor(r), r.tipo!, t) : this.valor(r);
      }
      case 'call': return this.chamada(e);
      case 'idx': case 'membro': {
        const t = e.tipo!;
        const end = this.endereco(e);
        if (t.k === 'array' || t.k === 'struct') return end;
        return this.ler(t, end);
      }
      case 'cast': {
        const v = this.valor(e.a);
        return e.para.k === 'void' ? 0 : this.converterPara(v, decair(e.a.tipo!), e.para);
      }
      case 'sizeof': return e.deTipo ? tamanho(e.deTipo) : tamanho(e.a!.tipo!);
      case 'virgula': this.valor(e.a); return this.valor(e.b);
      case 'lista': return 0;
    }
  }

  converterPara(v: number, de: TipoC, para: TipoC): number {
    if (para.k === 'void' || para.k === 'struct' || para.k === 'array') return v;
    if (ehReal(de) && ehInteiro(para)) {
      if (para.k === 'int' && para.nome === '_Bool') return v ? 1 : 0;
      return converter(Math.trunc(v), para);
    }
    return converter(v, para);
  }

  unario(e: Extract<Expr, { k: 'un' }>): number {
    switch (e.op) {
      case '&': return this.endereco(e.a);
      case '*': {
        const p = this.valor(e.a);
        const t = e.tipo!;
        if (t.k === 'array' || t.k === 'struct' || t.k === 'func') return p;
        return this.ler(t, p);
      }
      case '-': { const t = e.tipo!; return converter(-this.converterPara(this.valor(e.a), e.a.tipo!, t), t); }
      case '+': return this.converterPara(this.valor(e.a), e.a.tipo!, e.tipo!);
      case '!': return this.valor(e.a) === 0 ? 1 : 0;
      case '~': { const t = e.tipo!; return converter(~this.converterPara(this.valor(e.a), e.a.tipo!, t), t); }
      case '++': case '--': {
        const t = e.a.tipo!;
        const end = this.endereco(e.a);
        const d = t.k === 'ptr' ? tamanho(t.alvo) : 1;
        const v = this.ler(t, end) + (e.op === '++' ? d : -d);
        this.escrever(t, end, v);
        return converter(v, t);
      }
    }
    return 0;
  }

  binario(e: Extract<Expr, { k: 'bin' }>): number {
    const op = e.op;
    if (op === '&&') return this.verdade(e.a) && this.verdade(e.b) ? 1 : 0;
    if (op === '||') return this.verdade(e.a) || this.verdade(e.b) ? 1 : 0;
    const ta = decair(e.a.tipo!), tb = decair(e.b.tipo!);
    let a = this.valor(e.a), b = this.valor(e.b);
    if (ta.k === 'ptr' || tb.k === 'ptr') {
      if (op === '+') return ta.k === 'ptr' ? a + b * tamanho(ta.alvo) : b + a * tamanho((tb as Extract<TipoC, { k: 'ptr' }>).alvo);
      if (op === '-') return ta.k === 'ptr' && tb.k === 'ptr' ? Math.trunc((a - b) / Math.max(1, tamanho(ta.alvo))) : a - b * tamanho((ta as Extract<TipoC, { k: 'ptr' }>).alvo);
      return comparar(op, a, b);
    }
    const t = op === '<<' || op === '>>' ? promover(ta) : comum(ta, tb);
    a = this.converterPara(a, ta, t);
    b = op === '<<' || op === '>>' ? this.converterPara(b, tb, promover(tb)) : this.converterPara(b, tb, t);
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) return comparar(op, a, b);
    if (ehReal(t)) {
      const r = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
      return t.k === 'float' ? Math.fround(r) : r;
    }
    switch (op) {
      case '+': return converter(a + b, t);
      case '-': return converter(a - b, t);
      case '*': return converter(tamanho(t) <= 4 ? (semSinal(t) ? Math.imul(a, b) >>> 0 : Math.imul(a, b)) : Number(BigInt.asIntN(64, BigInt(a) * BigInt(b))), t);
      case '/': if (b === 0) throw this.sinal('SIGFPE'); return converter(Math.trunc(a / b), t);
      case '%': if (b === 0) throw this.sinal('SIGFPE'); return converter(a % b, t);
      case '&': return converter(tamanho(t) <= 4 ? a & b : Number(BigInt(a) & BigInt(b)), t);
      case '|': return converter(tamanho(t) <= 4 ? a | b : Number(BigInt(a) | BigInt(b)), t);
      case '^': return converter(tamanho(t) <= 4 ? a ^ b : Number(BigInt(a) ^ BigInt(b)), t);
      case '<<': return converter(tamanho(t) <= 4 ? a << b : Number(BigInt(a) << BigInt(b)), t);
      case '>>': return converter(tamanho(t) <= 4 ? (semSinal(t) ? a >>> b : a >> b) : Number(BigInt(a) >> BigInt(b)), t);
    }
    return 0;
  }

  atribuicao(e: Extract<Expr, { k: 'atrib' }>): number {
    const t = e.a.tipo!;
    if (e.op === '=') {
      const v = this.valor(e.b);
      const end = this.endereco(e.a);
      if (t.k === 'struct') { this.copiar(end, v, tamanho(t)); return end; }
      const x = this.converterPara(v, decair(e.b.tipo!), t);
      this.escrever(t, end, x);
      return converter(x, t);
    }
    const end = this.endereco(e.a);
    const atual = this.ler(t, end);
    const b = this.valor(e.b);
    const op = e.op.slice(0, -1);
    const tb = decair(e.b.tipo!);
    let r: number;
    if (t.k === 'ptr') r = op === '+' ? atual + b * tamanho(t.alvo) : atual - b * tamanho(t.alvo);
    else {
      const c = op === '<<' || op === '>>' ? promover(t) : comum(t, tb);
      const x = this.converterPara(atual, t, c), y = this.converterPara(b, tb, c);
      if (ehReal(c)) r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x / y;
      else {
        switch (op) {
          case '+': r = x + y; break; case '-': r = x - y; break;
          case '*': r = tamanho(c) <= 4 ? Math.imul(x, y) : Number(BigInt.asIntN(64, BigInt(x) * BigInt(y))); break;
          case '/': if (y === 0) throw this.sinal('SIGFPE'); r = Math.trunc(x / y); break;
          case '%': if (y === 0) throw this.sinal('SIGFPE'); r = x % y; break;
          case '&': r = x & y; break; case '|': r = x | y; break; case '^': r = x ^ y; break;
          case '<<': r = x << y; break; default: r = x >> y;
        }
        r = converter(r, c);
      }
      r = this.converterPara(r, c, t);
    }
    this.escrever(t, end, r);
    return converter(r, t);
  }

  chamada(e: Extract<Expr, { k: 'call' }>): number {
    this.quadro.lugar = { arq: e.ini.arq, lin: e.ini.lin };
    const s = e.f.k === 'id' ? (e.f as Expr & { sim?: Simbolo }).sim : undefined;
    let alvo: Funcao | undefined;
    let nome = '';
    if (s?.k === 'func') {
      nome = s.nome;
      alvo = this.prog.funcoes.get(s.nome);
    } else {
      const end = this.valor(e.f);
      alvo = this.funcPorEndereco.get(end);
      if (!alvo) throw this.sinal('SIGSEGV', end);
    }
    if (!alvo) return this.nativa(nome, e);
    // o gcc avalia os argumentos da direita para a esquerda
    const args = argumentosDaDireita(e.args, (a, i) => {
      const v = this.valor(a);
      const pt = alvo!.tipo.params[i];
      if (!pt) return v;
      if (pt.k === 'struct') { const tmp = this.reservarTemp(tamanho(pt)); this.copiar(tmp, v, tamanho(pt)); return tmp; }
      return this.converterPara(v, decair(a.tipo!), pt);
    });
    const slot = alvo.tipo.ret.k === 'struct' ? this.reservarTemp(tamanho(alvo.tipo.ret)) : 0;
    this.passo();
    return this.chamar(alvo, args, slot);
  }

  // ---------- a biblioteca ----------
  nativa(nome: string, e: Extract<Expr, { k: 'call' }>): number {
    const nat = NATIVAS[nome];
    if (!nat) throw new Error(`função sem corpo: ${nome}`);
    const vals = argumentosDaDireita(e.args, (a, i) => {
      const v = this.valor(a);
      const pt = nat.tipo.params[i];
      if (pt) return this.converterPara(v, decair(a.tipo!), pt);
      const at = decair(a.tipo!);
      if (at.k === 'float') return v;
      return v;
    });
    const pilhaAqui = () => this.pilhaDoValgrind();
    switch (nome) {
      case 'printf': {
        const fmt = this.textoC(vals[0]);
        const r = formatar(fmt, this.argumentosDoFormato(fmt, e.args.slice(1), vals.slice(1), 'printf'));
        this.escreverSaida(bytesDe(r));
        return r.length;
      }
      case 'fprintf': {
        const fmt = this.textoC(vals[1]);
        const r = formatar(fmt, this.argumentosDoFormato(fmt, e.args.slice(2), vals.slice(2)));
        if (this.ehStderr(vals[0])) this.pedacos.push({ canal: 'err', bytes: bytesDe(r) });
        else this.escreverSaida(bytesDe(r));
        return r.length;
      }
      case 'sprintf': case 'snprintf': {
        const ini = nome === 'sprintf' ? 1 : 2;
        const fmt = this.textoC(vals[ini]);
        let r = formatar(fmt, this.argumentosDoFormato(fmt, e.args.slice(ini + 1), vals.slice(ini + 1)));
        const n = r.length;
        if (nome === 'snprintf') r = r.slice(0, Math.max(0, vals[1] - 1));
        const bs = bytesDe(r);
        bs.forEach((b, i) => this.porByte(vals[0] + i, b));
        if (nome === 'sprintf' || vals[1] > 0) this.porByte(vals[0] + bs.length, 0);
        return n;
      }
      case 'puts': { const s = this.textoC(vals[0]); this.escreverSaida([...bytesDe(s), 10]); return s.length + 1; }
      case 'putchar': this.escreverSaida([vals[0] & 255]); return vals[0] & 255;
      case 'getchar': return this.lerByte();
      case 'fgets': {
        const dest = vals[0], n = vals[1];
        this.usarEntrada();
        if (this.posEntrada >= this.entrada.length) return 0;
        let i = 0;
        while (i < n - 1 && this.posEntrada < this.entrada.length) {
          const b = this.entrada[this.posEntrada++];
          this.porByte(dest + i++, b);
          if (b === 10) break;
        }
        this.porByte(dest + i, 0);
        return dest;
      }
      case 'scanf': return this.scanf(this.textoC(vals[0]), vals.slice(1), e.args.slice(1));
      case 'malloc': case 'calloc': {
        const tam = nome === 'malloc' ? vals[0] : vals[0] * vals[1];
        const end = this.mem.malloc(tam, pilhaAqui(), nome);
        if (end && nome === 'calloc') for (let i = 0; i < tam; i++) this.mem.heap.bytes[end - this.mem.heap.base + i] = 0;
        return end;
      }
      case 'realloc': {
        const antigo = vals[0], tam = vals[1];
        const novo = this.mem.malloc(tam, pilhaAqui(), 'realloc');
        if (antigo) {
          const b = this.mem.vivo(antigo);
          if (b) {
            for (let i = 0; i < Math.min(b.tamanho, tam); i++) this.mem.heap.bytes[novo - this.mem.heap.base + i] = this.mem.heap.bytes[antigo - this.mem.heap.base + i];
            this.mem.liberar(b, pilhaAqui());
          }
        }
        return novo;
      }
      case 'free': this.liberar(vals[0]); return 0;
      case 'exit': this.descarregar(); throw new Saiu(vals[0]);
      case 'abort': throw this.sinal('SIGABRT');
      case 'atoi': { const m = this.textoC(vals[0]).match(/^\s*[-+]?\d+/); return m ? converter(parseInt(m[0], 10), INT) : 0; }
      case 'atof': { const m = this.textoC(vals[0]).match(/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/); return m ? parseFloat(m[0]) : 0; }
      case 'abs': return Math.abs(vals[0]) | 0;
      case 'rand': {
        this.rand = (this.rand * 1103515245 + 12345) >>> 0;
        return (this.rand >>> 1) & 0x7fffffff;
      }
      case 'srand': this.rand = vals[0] >>> 0; return 0;
      case 'strlen': return this.textoC(vals[0], 'strlen').length;
      case 'strcpy': case 'strncpy': {
        const n = nome === 'strncpy' ? vals[2] : Infinity;
        let i = 0;
        for (; i < n; i++) { const b = this.byte(vals[1] + i, nome); this.porByte(vals[0] + i, b, nome); if (b === 0) break; }
        for (i++; nome === 'strncpy' && i < n; i++) this.porByte(vals[0] + i, 0, nome);
        return vals[0];
      }
      case 'strcat': {
        let fim = vals[0];
        while (this.byte(fim, 'strcat')) fim++;
        let i = 0;
        for (;; i++) { const b = this.byte(vals[1] + i, 'strcat'); this.porByte(fim + i, b, 'strcat'); if (b === 0) break; }
        return vals[0];
      }
      case 'strcmp': case 'strncmp': {
        const n = nome === 'strncmp' ? vals[2] : Infinity;
        for (let i = 0; i < n; i++) {
          const a = this.byte(vals[0] + i, nome), b = this.byte(vals[1] + i, nome);
          if (a !== b) return a - b;
          if (a === 0) return 0;
        }
        return 0;
      }
      case 'strchr': {
        for (let i = 0; ; i++) { const b = this.byte(vals[0] + i, 'strchr'); if (b === (vals[1] & 255)) return vals[0] + i; if (b === 0) return 0; }
      }
      case 'strcspn': {
        const a = this.textoC(vals[0], 'strcspn'), b = this.textoC(vals[1], 'strcspn');
        let i = 0;
        while (i < a.length && !b.includes(a[i])) i++;
        return i;
      }
      case 'strrchr': {
        let r = 0;
        for (let i = 0; ; i++) { const b = this.byte(vals[0] + i, 'strrchr'); if (b === (vals[1] & 255)) r = vals[0] + i; if (b === 0) return r; }
      }
      case 'strstr': {
        const h = this.textoC(vals[0], 'strstr'), n = this.textoC(vals[1], 'strstr');
        const i = h.indexOf(n);
        return i < 0 ? 0 : vals[0] + i;
      }
      case 'strdup': {
        const s = this.textoC(vals[0], 'strdup');
        const end = this.mem.malloc(s.length + 1, pilhaAqui());
        for (let i = 0; i <= s.length; i++) this.porByte(end + i, i < s.length ? s.charCodeAt(i) : 0);
        return end;
      }
      case 'memset': for (let i = 0; i < vals[2]; i++) this.porByte(vals[0] + i, vals[1], 'memset'); return vals[0];
      case 'memcpy': this.copiar(vals[0], vals[1], vals[2], 'memcpy'); return vals[0];
      case 'toupper': return vals[0] >= 97 && vals[0] <= 122 ? vals[0] - 32 : vals[0];
      case 'tolower': return vals[0] >= 65 && vals[0] <= 90 ? vals[0] + 32 : vals[0];
      case 'isdigit': return vals[0] >= 48 && vals[0] <= 57 ? 2048 : 0;
      case 'isalpha': return (vals[0] >= 65 && vals[0] <= 90) || (vals[0] >= 97 && vals[0] <= 122) ? 1024 : 0;
      case 'isspace': return [32, 9, 10, 11, 12, 13].includes(vals[0]) ? 8192 : 0;
      case 'sqrt': return Math.sqrt(vals[0]);
      case 'pow': return Math.pow(vals[0], vals[1]);
      case 'fabs': return Math.abs(vals[0]);
    }
    throw new Error(`função da biblioteca sem corpo no simulador: ${nome}`);
  }

  ehStderr(p: number): boolean { return p === ARQUIVOS_PADRAO.stderr; }

  liberar(end: number): void {
    if (end === 0) return;
    const pilha = this.pilhaDoValgrind();
    const b = this.mem.vivo(end);
    if (b) { this.mem.liberar(b, pilha); return; }
    if (this.op.valgrind) {
      this.mem.frees++;
      const P = `==${this.pid}==`;
      const texto = `${P} Invalid free() / delete / delete[] / realloc()\n` + this.linhasDaPilha(['free (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)', ...pilha]) + this.descreverEndereco(end) + `${P} \n`;
      this.registrarVg(`free|${pilha.join('|')}`, texto);
      return;
    }
    const antigo = this.mem.blocos.find(x => x.endereco === end && x.livre);
    throw this.sinal('SIGABRT', 0, antigo ? 'free(): double free detected in tcache 2' : 'free(): invalid pointer');
  }

  usarEntrada(): void {
    if (!this.entradaUsada) { this.entradaUsada = true; this.alocarInterno((this.op.entradaEhTerminal ?? true) ? 1024 : 4096); }
    if (this.terminal) this.descarregar();
  }

  lerByte(): number {
    this.usarEntrada();
    if (this.posEntrada >= this.entrada.length) return -1;
    return this.entrada[this.posEntrada++];
  }

  scanf(fmt: string, alvos: number[], args: Expr[]): number {
    this.usarEntrada();
    let n = 0, k = 0;
    const ent = this.entrada;
    const pularEspaco = () => { while (this.posEntrada < ent.length && [32, 9, 10, 13, 11, 12].includes(ent[this.posEntrada])) this.posEntrada++; };
    for (const p of lerFormato(fmt)) {
      if (p.literal !== undefined) {
        for (const c of p.literal) {
          if (/\s/.test(c)) { pularEspaco(); continue; }
          if (ent[this.posEntrada] === c.charCodeAt(0)) this.posEntrada++;
          else return n;
        }
        continue;
      }
      if (p.conv !== 'c') pularEspaco();
      if (this.posEntrada >= ent.length) return n === 0 ? -1 : n;
      const alvo = alvos[k], arg = args[k];
      k++;
      const rest = String.fromCharCode(...ent.slice(this.posEntrada, this.posEntrada + 400));
      const t = arg ? decair(arg.tipo!) : null;
      const at = t?.k === 'ptr' ? t.alvo : INT;
      if ('di'.includes(p.conv)) {
        const m = rest.match(/^[-+]?\d+/);
        if (!m) return n;
        this.posEntrada += m[0].length;
        this.escrever(at, alvo, parseInt(m[0], 10));
      } else if (p.conv === 'u') {
        const m = rest.match(/^[-+]?\d+/);
        if (!m) return n;
        this.posEntrada += m[0].length;
        this.escrever(at, alvo, parseInt(m[0], 10));
      } else if ('feEgG'.includes(p.conv)) {
        const m = rest.match(/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/);
        if (!m) return n;
        this.posEntrada += m[0].length;
        this.escrever(p.mod === 'l' ? DOUBLE : { k: 'float' }, alvo, parseFloat(m[0]));
      } else if (p.conv === 's') {
        let i = 0;
        while (this.posEntrada < ent.length && ![32, 9, 10, 13].includes(ent[this.posEntrada]) && (p.largura === null || i < p.largura)) this.porByte(alvo + i++, ent[this.posEntrada++]);
        this.porByte(alvo + i, 0);
      } else if (p.conv === 'c') {
        this.porByte(alvo, ent[this.posEntrada++]);
      } else return n;
      n++;
    }
    return n;
  }

  argumentosDoFormato(fmt: string, args: Expr[], vals: number[], quem?: string): Argumento[] {
    const r: Argumento[] = [];
    let k = 0;
    for (const p of lerFormato(fmt)) {
      if (p.literal !== undefined) continue;
      const pega = () => { const i = k++; return { v: vals[i] ?? 0, e: args[i] }; };
      if (p.largura === -1) r.push({ valor: pega().v });
      if (p.precisao === -1) r.push({ valor: pega().v });
      const { v, e } = pega();
      const t = e ? decair(e.tipo!) : INT;
      if (p.conv === 's') r.push({ valor: v, texto: () => (v === 0 ? '(null)' : this.textoC(v, quem === 'printf' ? PRINTF_S : undefined)) });
      else if ('fFeEgG'.includes(p.conv)) r.push({ valor: ehReal(t) ? v : 0 });
      else if ('dic'.includes(p.conv)) r.push({ valor: p.mod.startsWith('l') || p.mod === 'z' ? Math.trunc(v) : converter(Math.trunc(ehReal(t) ? 0 : v), INT) });
      else if ('uxXo'.includes(p.conv)) r.push({ valor: p.mod.startsWith('l') || p.mod === 'z' ? (v < 0 ? Number(BigInt.asUintN(64, BigInt(Math.trunc(v)))) : v) : (Math.trunc(v) >>> 0) });
      else r.push({ valor: v });
    }
    return r;
  }
}

function argumentosDaDireita(args: Expr[], f: (a: Expr, i: number) => number): number[] {
  const r: number[] = new Array(args.length);
  for (let i = args.length - 1; i >= 0; i--) r[i] = f(args[i], i);
  return r;
}

function bytesDe(s: string): number[] {
  const r: number[] = [];
  for (let i = 0; i < s.length; i++) r.push(s.charCodeAt(i) & 255);
  return r;
}

function comparar(op: string, a: number, b: number): number {
  switch (op) {
    case '==': return a === b ? 1 : 0;
    case '!=': return a !== b ? 1 : 0;
    case '<': return a < b ? 1 : 0;
    case '>': return a > b ? 1 : 0;
    case '<=': return a <= b ? 1 : 0;
    default: return a >= b ? 1 : 0;
  }
}

function milhar(n: number): string {
  return n.toLocaleString('en-US');
}

/** O valor no tamanho e no sinal do tipo, com a volta que o inteiro de verdade dá. */
export function converter(v: number, t: TipoC): number {
  if (t.k === 'float') return Math.fround(v);
  if (t.k === 'double') return v;
  if (t.k === 'ptr') return v < 0 ? Number(BigInt.asUintN(64, BigInt(Math.trunc(v)))) : v;
  if (t.k !== 'int') return v;
  if (t.nome === '_Bool') return v ? 1 : 0;
  if (!Number.isFinite(v)) return 0;
  const x = Math.trunc(v);
  switch (tamanho(t)) {
    case 1: return semSinal(t) ? x & 255 : (x << 24) >> 24;
    case 2: return semSinal(t) ? x & 0xffff : (x << 16) >> 16;
    case 4: return semSinal(t) ? x >>> 0 : x | 0;
    default: return Number.isSafeInteger(x) ? (semSinal(t) && x < 0 ? Number(BigInt.asUintN(64, BigInt(x))) : x) : Number(semSinal(t) ? BigInt.asUintN(64, BigInt(x)) : BigInt.asIntN(64, BigInt(x)));
  }
}
