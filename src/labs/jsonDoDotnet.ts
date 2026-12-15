import type { InfoDeTipo, MembroInfo } from './csharpAnalisador';
import { type Tipo, DYN, nom, semAnul } from './csharpTipos';
import { Car, Dec, textoDeDouble } from './csharpValores';
import { Objeto, Colecao, Dicio, Sequencia, TuplaCs, EnumValor, DataCs, Par, utc, type Valor } from './csharpObjetos';
import type { Executor } from './csharpExecucao';

/**
 * O `System.Text.Json` com as opções que o ASP.NET Core usa (`JsonSerializerDefaults.Web`).
 *
 * ── Escrever ─────────────────────────────────────────────────────────────
 * Os nomes saem em camelCase, pela regra do `JsonNamingPolicy.CamelCase`, que
 * não é "a primeira letra minúscula": `ID` vira `id` e `URLBase` vira
 * `urlBase`, porque a sigla inteira do começo desce junto. Só propriedades
 * públicas saem, e campo não sai — é por isso que uma tupla vira `{}`. O tipo
 * que decide o que sai é o declarado, e não o do objeto: quem devolve
 * `Membro` não manda as propriedades a mais de quem herdou dele. O decimal
 * guarda a escala (`10.50`), e o texto só escapa as aspas, a barra, os
 * caracteres de controle e o que não cabe em 16 bits — o ASP.NET não escapa
 * `<`, `&` nem acento.
 *
 * ── Ler ──────────────────────────────────────────────────────────────────
 * O leitor anda pelos bytes em UTF-8, porque é assim que o .NET conta a
 * posição do erro (`BytePositionInLine`), e o "é" ocupa dois. Ele lê um
 * pedaço por vez, como o `Utf8JsonReader`, e o erro de sintaxe aparece no
 * ponto em que o conversor pediu o pedaço seguinte: é por isso que
 * `{"id":x}` diz `Path: $.id`. Os nomes casam sem diferença de maiúscula,
 * número pode vir entre aspas, e propriedade que não existe é ignorada —
 * as três opções da web.
 */

/* ────────────────────────────────────────────────────────────────────────
   Nomes
   ──────────────────────────────────────────────────────────────────────── */

/** `JsonNamingPolicy.CamelCase`: as maiúsculas do começo descem até a última antes de uma minúscula. */
export function camelCase(nome: string): string {
  if (!nome || !ehMaiuscula(nome[0])) return nome;
  const c = [...nome];
  for (let i = 0; i < c.length; i++) {
    if (i === 1 && !ehMaiuscula(c[i])) break;
    const temProxima = i + 1 < c.length;
    if (i > 0 && temProxima && !ehMaiuscula(c[i + 1])) {
      if (c[i + 1] === ' ') c[i] = c[i].toLowerCase();
      break;
    }
    c[i] = c[i].toLowerCase();
  }
  return c.join('');
}

function ehMaiuscula(ch: string): boolean {
  return ch !== ch.toLowerCase() && ch === ch.toUpperCase();
}

/* ────────────────────────────────────────────────────────────────────────
   Escrever
   ──────────────────────────────────────────────────────────────────────── */

export function textoDeDecimal(d: Dec): string {
  const neg = d.coef < 0n;
  let s = (neg ? -d.coef : d.coef).toString();
  if (d.escala > 0) {
    s = s.padStart(d.escala + 1, '0');
    s = `${s.slice(0, s.length - d.escala)}.${s.slice(s.length - d.escala)}`;
  }
  return neg ? `-${s}` : s;
}

export function textoJson(s: string): string {
  let r = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const ch = s[i];
    if (ch === '"') r += '\\"';
    else if (ch === '\\') r += '\\\\';
    else if (ch === '\n') r += '\\n';
    else if (ch === '\r') r += '\\r';
    else if (ch === '\t') r += '\\t';
    else if (ch === '\b') r += '\\b';
    else if (ch === '\f') r += '\\f';
    else if (c < 0x20 || (c >= 0xd800 && c <= 0xdfff) || c === 0x2028 || c === 0x2029 || c === 0x7f) {
      r += `\\u${c.toString(16).toUpperCase().padStart(4, '0')}`;
    } else r += ch;
  }
  return `${r}"`;
}

/** O texto da data como o `DateTime` sai no JSON: sem fuso, e a fração só até o último algarismo que não é zero. */
export function dataJson(d: DataCs): string {
  const x = new Date(d.ms);
  const p = (n: number, k = 2) => String(n).padStart(k, '0');
  let s = `${p(x.getUTCFullYear(), 4)}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}T${p(x.getUTCHours())}:${p(x.getUTCMinutes())}:${p(x.getUTCSeconds())}`;
  const ms = x.getUTCMilliseconds();
  if (ms) s += `.${p(ms, 3).replace(/0+$/, '')}`;
  return s;
}

export class CicloNoJson extends Error {}

/** As propriedades que o serializador escreve, na ordem em que o .NET as escreve: as da filha primeiro, depois as da mãe. */
export function propriedadesSerializaveis(ex: Executor, info: InfoDeTipo): MembroInfo[] {
  const r: MembroInfo[] = [];
  const vistos = new Set<string>();
  for (const nivel of ex.cadeia(info)) {
    if (nivel.biblioteca) continue;
    for (const m of nivel.membros.values()) {
      if (m.campo || m.estatico || m.constante || m.acesso !== 'public' || !m.temGet || vistos.has(m.nome)) continue;
      vistos.add(m.nome);
      r.push(m);
    }
  }
  return r;
}

/**
 * O valor em JSON. `tipo` é o declarado — o do retorno do `MapGet`, o da
 * propriedade —, e é ele quem escolhe as propriedades; `object` deixa o
 * valor dizer o próprio tipo, como no .NET.
 */
export function paraJson(ex: Executor, v: Valor, tipo: Tipo = DYN, profundidade = 0): string {
  if (profundidade > 64) throw new CicloNoJson();
  if (v === null || v === undefined) return 'null';
  const t = semAnul(tipo);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return textoJson(v);
  if (typeof v === 'number') {
    const n = t.k === 'nom' ? t.nome : '';
    /* Sem tipo, o número inteiro grande demais para um `long` só pode ter sido um `double`. */
    if (n === 'double' || n === 'float' || !Number.isInteger(v) || Math.abs(v) >= 1e17) {
      if (!Number.isFinite(v)) throw new Falha('número infinito no JSON');
      return textoDeDouble(v, n === 'float').replace(',', '.');
    }
    return String(v);
  }
  if (v instanceof Dec) return textoDeDecimal(v);
  if (v instanceof Car) return textoJson(String.fromCharCode(v.cod));
  if (v instanceof DataCs) return textoJson(dataJson(v));
  if (v instanceof EnumValor) return String(v.num);
  if (v instanceof TuplaCs) return '{}';
  if (v instanceof Dicio) {
    const partes = [...v.mapa.values()].map(({ k, v: x }) => `${textoJson(ex.texto(k, v.tk))}:${paraJson(ex, x, v.tv, profundidade + 1)}`);
    return `{${partes.join(',')}}`;
  }
  if (v instanceof Colecao || v instanceof Sequencia) {
    const elem = v.elem;
    return `[${ex.enumerar(v).map(x => paraJson(ex, x, elem, profundidade + 1)).join(',')}]`;
  }
  if (v instanceof Par) {
    return `{"key":${paraJson(ex, v.chave, v.tk, profundidade + 1)},"value":${paraJson(ex, v.valor, v.tv, profundidade + 1)}}`;
  }
  if (v instanceof Objeto) {
    if (v.tipo.nomeCompleto.startsWith('<>f__AnonymousType')) {
      const partes = [...v.campos.entries()].map(([k, x]) => `${textoJson(camelCase(k))}:${paraJson(ex, x, v.tiposDosCampos?.get(k) ?? DYN, profundidade + 1)}`);
      return `{${partes.join(',')}}`;
    }
    /* O declarado escolhe as propriedades; `object` e interface deixam o objeto dizer. */
    const declarado = t.k === 'nom' ? ex.analise.tipos.get(t.nome) : undefined;
    const info = declarado && !declarado.biblioteca && declarado.tipo !== 'interface' ? declarado : v.tipo;
    const partes = propriedadesSerializaveis(ex, info).map(m => `${textoJson(camelCase(m.nome))}:${paraJson(ex, ex.lerMembro(v, m), m.tipo, profundidade + 1)}`);
    return `{${partes.join(',')}}`;
  }
  throw new Falha(`escrever ${ex.nomeEmTempoDeExecucao(v)} em JSON`);
}

/** O que o simulador não sabe escrever: sai como limite, e não como erro do programa. */
export class Falha extends Error {}

/* ────────────────────────────────────────────────────────────────────────
   Ler — o leitor
   ──────────────────────────────────────────────────────────────────────── */

type TipoDoPedaco = 'StartObject' | 'EndObject' | 'StartArray' | 'EndArray' | 'PropertyName' | 'String' | 'Number' | 'True' | 'False' | 'Null';

interface Pedaco {
  t: TipoDoPedaco;
  texto: string;
  linha: number;
  /** A posição na linha depois do pedaço, em bytes: é a que o erro de conversão escreve. */
  depois: number;
}

/** O erro do `Utf8JsonReader`: a sintaxe quebrada. */
export class ErroDoLeitor extends Error {
  /** Onde o conversor estava quando pediu o pedaço quebrado: `$.id`. */
  caminho = '$';
  constructor(public mensagem: string, public linha: number, public posicao: number) { super(mensagem); }
}

/** O erro do conversor, com o que o .NET põe dentro dele. */
export class ErroDeConversao extends Error {
  constructor(
    public mensagem: string,
    public caminho: string,
    public linha: number,
    public posicao: number,
    public interno: { tipo: string; mensagem: string } | null,
  ) { super(mensagem); }
}

const bytesDe = (cod: number) => (cod < 0x80 ? 1 : cod < 0x800 ? 2 : cod < 0x10000 ? 3 : 4);

class Leitor {
  i = 0;
  linha = 0;
  /** O byte em que a linha atual começou. */
  inicioDaLinha = 0;
  bytes = 0;
  pilha: ('o' | 'a')[] = [];
  /** O que se espera agora: um valor, um nome de propriedade, ou o que vem depois de um valor. */
  estado: 'valor' | 'nome' | 'depois' | 'fim' = 'valor';
  /** A vírgula acabou de passar: o `}` ou o `]` seguinte é vírgula sobrando. */
  depoisDaVirgula = false;
  /** A posição da vírgula, que é onde o leitor para quando os dados acabam logo depois dela. */
  bytesDaVirgula = 0;
  /** Os dois-pontos acabaram de passar. */
  constructor(public s: string) {}

  get pos(): number { return this.bytes - this.inicioDaLinha; }

  avancar(): string {
    const cod = this.s.codePointAt(this.i)!;
    const ch = String.fromCodePoint(cod);
    this.i += ch.length;
    this.bytes += bytesDe(cod);
    if (ch === '\n') { this.linha++; this.inicioDaLinha = this.bytes; }
    return ch;
  }

  pularEspaco(): void {
    while (this.i < this.s.length && ' \t\r\n'.includes(this.s[this.i])) this.avancar();
  }

  erro(m: string, pos = this.pos): never { throw new ErroDoLeitor(m, this.linha, pos); }

  car(): string { return this.i < this.s.length ? String.fromCodePoint(this.s.codePointAt(this.i)!) : ''; }

  /** O próximo pedaço, ou `null` no fim dos dados. */
  proximo(): Pedaco | null {
    this.pularEspaco();
    if (this.i >= this.s.length) {
      if (this.pilha.length) {
        if (this.depoisDaVirgula) {
          this.erro('Expected start of a property name or value, but instead reached end of data.', this.bytesDaVirgula - this.inicioDaLinha);
        }
        this.erro('Expected depth to be zero at the end of the JSON payload. There is an open JSON object or array that should be closed.');
      }
      if (this.estado === 'valor') this.erro('Expected a value, but instead reached end of data.');
      return null;
    }
    const ch = this.car();
    if (this.estado === 'fim') this.erro(`'${ch}' is invalid after a single JSON value. Expected end of data.`);
    if (this.estado === 'depois') {
      const topo = this.pilha[this.pilha.length - 1];
      if (ch === ',') {
        this.bytesDaVirgula = this.bytes;
        this.avancar();
        this.depoisDaVirgula = true;
        this.estado = topo === 'o' ? 'nome' : 'valor';
        return this.proximo();
      }
      if ((ch === '}' && topo === 'o') || (ch === ']' && topo === 'a')) return this.fechar(ch);
      this.erro(`'${ch}' is invalid after a value. Expected either ',', '${topo === 'o' ? '}' : ']'}', or '${topo === 'o' ? ']' : '}'}'.`);
    }
    if (this.estado === 'nome') {
      if (ch === '}') {
        if (this.depoisDaVirgula) this.erro('The JSON object contains a trailing comma at the end which is not supported in this mode. Change the reader options.');
        return this.fechar(ch);
      }
      if (ch !== '"') this.erro(`'${ch}' is an invalid start of a property name. Expected a '"'.`);
      const texto = this.lerTexto();
      this.pularEspaco();
      if (this.car() !== ':') {
        if (this.i >= this.s.length) this.erro('Expected a value, but instead reached end of data.');
        this.erro(`'${this.car()}' is invalid after a property name. Expected a ':'.`);
      }
      this.avancar();
      this.estado = 'valor';
      this.depoisDaVirgula = false;
      return { t: 'PropertyName', texto, linha: this.linha, depois: this.pos };
    }
    /* estado 'valor' */
    if (ch === ']' && this.pilha[this.pilha.length - 1] === 'a') {
      if (this.depoisDaVirgula) this.erro('The JSON array contains a trailing comma at the end which is not supported in this mode. Change the reader options.');
      return this.fechar(ch);
    }
    this.depoisDaVirgula = false;
    if (ch === '{') { this.avancar(); this.pilha.push('o'); this.estado = 'nome'; return { t: 'StartObject', texto: '{', linha: this.linha, depois: this.pos }; }
    if (ch === '[') { this.avancar(); this.pilha.push('a'); this.estado = 'valor'; return { t: 'StartArray', texto: '[', linha: this.linha, depois: this.pos }; }
    let p: Pedaco;
    if (ch === '"') p = { t: 'String', texto: this.lerTexto(), linha: this.linha, depois: 0 };
    else if (ch === '-' || (ch >= '0' && ch <= '9')) p = { t: 'Number', texto: this.lerNumero(), linha: this.linha, depois: 0 };
    else if (this.s.startsWith('true', this.i)) { for (let k = 0; k < 4; k++) this.avancar(); p = { t: 'True', texto: 'true', linha: this.linha, depois: 0 }; }
    else if (this.s.startsWith('false', this.i)) { for (let k = 0; k < 5; k++) this.avancar(); p = { t: 'False', texto: 'false', linha: this.linha, depois: 0 }; }
    else if (this.s.startsWith('null', this.i)) { for (let k = 0; k < 4; k++) this.avancar(); p = { t: 'Null', texto: 'null', linha: this.linha, depois: 0 }; }
    else this.erro(`'${ch}' is an invalid start of a value.`);
    p.depois = this.pos;
    this.estado = this.pilha.length ? 'depois' : 'fim';
    return p;
  }

  fechar(ch: string): Pedaco {
    this.avancar();
    this.pilha.pop();
    this.depoisDaVirgula = false;
    this.estado = this.pilha.length ? 'depois' : 'fim';
    return { t: ch === '}' ? 'EndObject' : 'EndArray', texto: ch, linha: this.linha, depois: this.pos };
  }

  lerTexto(): string {
    this.avancar();
    let r = '';
    for (;;) {
      if (this.i >= this.s.length) this.erro('Expected end of string, but instead reached end of data.');
      const ch = this.avancar();
      if (ch === '"') return r;
      if (ch === '\\') {
        if (this.i >= this.s.length) this.erro('Expected end of string, but instead reached end of data.');
        const e = this.avancar();
        const mapa: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (e in mapa) r += mapa[e];
        else if (e === 'u') {
          const h = this.s.slice(this.i, this.i + 4);
          if (!/^[0-9a-fA-F]{4}$/.test(h)) this.erro(`'${this.car()}' is not a hex digit following '\\u' within a JSON string. The string should be correctly escaped.`);
          for (let k = 0; k < 4; k++) this.avancar();
          r += String.fromCharCode(parseInt(h, 16));
        } else this.erro(`'${e}' is an invalid escapable character within a JSON string. The string should be correctly escaped.`, this.pos - 1);
        continue;
      }
      if (ch.charCodeAt(0) < 0x20) this.erro(`'0x${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}' is invalid within a JSON string. The string should be correctly escaped.`, this.pos - 1);
      r += ch;
    }
  }

  lerNumero(): string {
    const ini = this.i;
    if (this.car() === '-') this.avancar();
    const algarismos = () => { while (this.car() >= '0' && this.car() <= '9' && this.car() !== '') this.avancar(); };
    const exigir = (oQue: string) => {
      if (this.i >= this.s.length) this.erro(`Expected a digit ('0'-'9'), but instead reached end of data.`);
      if (!(this.car() >= '0' && this.car() <= '9')) this.erro(`'${this.car()}' is invalid within a number, immediately after ${oQue}. Expected a digit ('0'-'9').`);
    };
    if (this.car() === '0') this.avancar();
    else { exigir('a sign character (\'-\')'); algarismos(); }
    if (this.car() === '.') { this.avancar(); exigir('a decimal point (\'.\')'); algarismos(); }
    if (this.car() === 'e' || this.car() === 'E') {
      this.avancar();
      if (this.car() === '+' || this.car() === '-') this.avancar();
      exigir('an exponent sign character (\'e\' or \'E\')');
      algarismos();
    }
    if (this.i >= this.s.length && this.pilha.length) {
      this.erro(`'${this.s[this.i - 1]}' is an invalid end of a number. Expected a delimiter.`);
    }
    const prox = this.car();
    if (prox && !' \t\r\n,]}'.includes(prox)) this.erro(`'${prox}' is an invalid end of a number. Expected a delimiter.`);
    return this.s.slice(ini, this.i);
  }
}

/* ────────────────────────────────────────────────────────────────────────
   Ler — o conversor
   ──────────────────────────────────────────────────────────────────────── */

const NOME_NUMERICO: Record<string, string> = {
  int: 'Int32', long: 'Int64', short: 'Int16', byte: 'Byte', double: 'Double', float: 'Single', decimal: 'Decimal',
  uint: 'UInt32', ulong: 'UInt64', sbyte: 'SByte', ushort: 'UInt16',
};
const LIMITES: Record<string, [number, number]> = {
  int: [-2147483648, 2147483647], short: [-32768, 32767], byte: [0, 255], sbyte: [-128, 127], ushort: [0, 65535],
  uint: [0, 4294967295],
};
/* Os de 64 bits se conferem em `bigint`: o `number` não guarda os extremos deles. */
const LIMITES_GRANDES: Record<string, [bigint, bigint]> = {
  long: [-(2n ** 63n), 2n ** 63n - 1n], ulong: [0n, 2n ** 64n - 1n],
};

class Conversor {
  leitor: Leitor;
  /** O `JsonNumberHandling.Strict`: o número escrito entre aspas não vira número. */
  estrito = false;
  constructor(public ex: Executor, texto: string) { this.leitor = new Leitor(texto); }

  /** O erro de conversão: "The JSON value could not be converted to X", no pedaço que acabou de passar. */
  falhar(para: string, caminho: string, p: Pedaco, interno: { tipo: string; mensagem: string } | null = null): never {
    throw new ErroDeConversao(`The JSON value could not be converted to ${para}.`, caminho, p.linha, p.depois, interno);
  }

  /** O próximo pedaço; `caminho` é o que o erro de sintaxe diz, se ele estiver quebrado. */
  pedir(caminho = '$'): Pedaco {
    try {
      const p = this.leitor.proximo();
      if (!p) throw new ErroDoLeitor('Expected a value, but instead reached end of data.', this.leitor.linha, this.leitor.pos);
      return p;
    } catch (e) {
      if (e instanceof ErroDoLeitor) e.caminho = caminho;
      throw e;
    }
  }

  nomeNoNet(t: Tipo): string {
    const s = semAnul(t);
    if (s.k === 'nom') {
      const info = this.ex.analise.tipos.get(s.nome);
      if (info) return info.biblioteca ? this.ex.nomeDotnet(s) : info.nomeCompleto;
    }
    return this.ex.nomeDotnet(s);
  }

  /** Lê um valor do tipo `t`, a partir do pedaço `p` que já foi lido. `paraErro` é o nome que o erro diz. */
  valor(p: Pedaco, t: Tipo, caminho: string, paraErro?: string): Valor {
    const anulavel = t.k === 'anul';
    const s = semAnul(t);
    const quem = paraErro ?? this.nomeNoNet(t);
    if (s.k === 'dyn') return this.qualquer(p);
    if (p.t === 'Null') {
      if (s.k === 'nom' && (NOME_NUMERICO[s.nome] || s.nome === 'bool' || s.nome === 'char' || s.nome === 'DateTime' || this.ex.analise.tipos.get(s.nome)?.tipo === 'enum') && !anulavel) {
        this.falhar(quem, caminho, p);
      }
      return null;
    }
    if (s.k === 'vetor' || (s.k === 'nom' && ['List', 'IEnumerable', 'IList', 'ICollection', 'IReadOnlyList', 'IReadOnlyCollection', 'HashSet'].includes(s.nome))) {
      if (p.t !== 'StartArray') this.falhar(quem, caminho, p);
      const elem = s.k === 'vetor' ? s.t : s.args[0] ?? DYN;
      const itens: Valor[] = [];
      for (let i = 0; ; i++) {
        const q = this.pedir(`${caminho}[${i}]`);
        if (q.t === 'EndArray') break;
        itens.push(this.valor(q, elem, `${caminho}[${i}]`));
      }
      return new Colecao(s.k === 'vetor' ? 'Array' : s.k === 'nom' && s.nome === 'HashSet' ? 'HashSet' : 'List', itens, elem);
    }
    if (s.k === 'nom' && (s.nome === 'Dictionary' || s.nome === 'IDictionary')) {
      if (p.t !== 'StartObject') this.falhar(quem, caminho, p);
      const [tk, tv] = [s.args[0] ?? DYN, s.args[1] ?? DYN];
      const d = new Dicio(tk, tv);
      for (;;) {
        const q = this.pedir(caminho);
        if (q.t === 'EndObject') break;
        const v = this.valor(this.pedir(`${caminho}.${q.texto}`), tv, `${caminho}.${q.texto}`);
        d.mapa.set(this.ex.chave(q.texto), { k: q.texto, v });
      }
      return d;
    }
    if (s.k !== 'nom') throw new Falha(`ler ${this.ex.nomeDotnet(s)} de JSON`);
    const n = s.nome;
    if (n === 'object') return this.qualquer(p);
    if (n === 'string') {
      if (p.t !== 'String') this.falhar(quem, caminho, p, { tipo: 'System.InvalidOperationException', mensagem: `Cannot get the value of a token type '${p.t}' as a string.` });
      return p.texto;
    }
    if (n === 'bool') {
      if (p.t !== 'True' && p.t !== 'False') this.falhar(quem, caminho, p, { tipo: 'System.InvalidOperationException', mensagem: `Cannot get the value of a token type '${p.t}' as a boolean.` });
      return p.t === 'True';
    }
    if (NOME_NUMERICO[n]) {
      const formato = { tipo: 'System.FormatException', mensagem: `Either the JSON value is not in a supported format, or is out of bounds for an ${NOME_NUMERICO[n]}.` };
      let texto: string;
      if (p.t === 'Number') texto = p.texto;
      else if (p.t === 'String' && !this.estrito) {
        /* A web lê número escrito entre aspas: `"3"` vira 3. */
        if (!/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(p.texto)) this.falhar(quem, caminho, p, formato);
        texto = p.texto;
      } else this.falhar(quem, caminho, p, { tipo: 'System.InvalidOperationException', mensagem: `Cannot get the value of a token type '${p.t}' as a number.` });
      if (n === 'decimal') {
        if (/[eE]/.test(texto)) return Dec.de(Number(texto));
        return Dec.de(texto);
      }
      if (n === 'double' || n === 'float') return Number(texto);
      if (!/^-?\d+$/.test(texto)) this.falhar(quem, caminho, p, formato);
      if (LIMITES_GRANDES[n]) {
        const [min, max] = LIMITES_GRANDES[n];
        if (BigInt(texto) < min || BigInt(texto) > max) this.falhar(quem, caminho, p, formato);
        return Number(texto);
      }
      const x = Number(texto);
      const [min, max] = LIMITES[n];
      if (x < min || x > max) this.falhar(quem, caminho, p, formato);
      return x;
    }
    if (n === 'char') {
      if (p.t !== 'String' || [...p.texto].length !== 1) this.falhar(quem, caminho, p);
      return new Car(p.texto.charCodeAt(0));
    }
    if (n === 'DateTime') {
      if (p.t !== 'String') this.falhar(quem, caminho, p, { tipo: 'System.InvalidOperationException', mensagem: `Cannot get the value of a token type '${p.t}' as a string.` });
      const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,7}))?)?)?$/.exec(p.texto);
      if (!m) this.falhar(quem, caminho, p, { tipo: 'System.FormatException', mensagem: 'The JSON value is not in a supported DateTime format.' });
      const [, a, me, d, h = '0', mi = '0', se = '0', fr = ''] = m;
      return new DataCs(utc(+a, +me - 1, +d, +h, +mi, +se, Math.floor(Number(`0.${fr || '0'}`) * 1000)));
    }
    const info = this.ex.analise.tipos.get(n);
    if (!info || info.biblioteca) throw new Falha(`ler ${this.ex.nomeDotnet(s)} de JSON`);
    if (info.tipo === 'enum') {
      if (p.t !== 'Number' || !/^-?\d+$/.test(p.texto)) this.falhar(quem, caminho, p);
      const num = Number(p.texto);
      const i = info.valores.findIndex((_, k) => this.ex.valorDoEnum(info, info.valores[k], k) === num);
      return new EnumValor(info, i >= 0 ? info.valores[i] : String(num), num);
    }
    if (p.t !== 'StartObject') this.falhar(quem, caminho, p);
    return this.objeto(info, s.args, caminho);
  }

  /** O objeto de uma classe do programa: pelo construtor sem parâmetro e as propriedades, ou pelo único construtor que houver. */
  objeto(info: InfoDeTipo, args: Tipo[], caminho: string): Objeto {
    const publicos = info.construtores.filter(c => c.acesso === 'public');
    const vazio = publicos.find(c => c.params.length === 0);
    const ctor = vazio ?? (publicos.length === 1 ? publicos[0] : undefined);
    if (!ctor) throw new Falha(`ler ${info.nomeCompleto} de JSON sem um construtor que o serializador saiba usar`);
    const props = propriedadesSerializaveis(this.ex, info);
    const porNome = (nome: string) => props.find(m => m.nome.toLowerCase() === nome.toLowerCase());
    const doCtor = new Map<string, Valor>();
    const depois: [MembroInfo, Valor][] = [];
    for (;;) {
      const q = this.pedir(caminho);
      if (q.t === 'EndObject') break;
      const nome = q.texto;
      const valorP = this.pedir(`${caminho}.${nome}`);
      const param = ctor.params.find(x => x.nome.toLowerCase() === nome.toLowerCase());
      if (param && !vazio) {
        doCtor.set(param.nome, this.valor(valorP, param.tipo, `${caminho}.${nome}`, info.nomeCompleto));
        continue;
      }
      const m = porNome(nome);
      if (!m || (!m.temSet && !m.init)) { this.pular(valorP); continue; }
      depois.push([m, this.valor(valorP, m.tipo, `${caminho}.${nome}`)]);
    }
    const valores = ctor.params.map(x => (doCtor.has(x.nome) ? doCtor.get(x.nome) : this.ex.padraoDe(x.tipo)));
    const o = this.ex.construir(info, args, ctor, valores);
    for (const [m, v] of depois) this.ex.escreverMembro(o, m, v);
    return o;
  }

  pular(p: Pedaco): void {
    if (p.t !== 'StartObject' && p.t !== 'StartArray') return;
    let nivel = 1;
    while (nivel) {
      const q = this.pedir();
      if (q.t === 'StartObject' || q.t === 'StartArray') nivel++;
      if (q.t === 'EndObject' || q.t === 'EndArray') nivel--;
    }
  }

  /** O que cai em `object`: o `JsonElement`, que aqui é o próprio texto. */
  qualquer(p: Pedaco): Valor {
    this.pular(p);
    throw new Falha('ler JSON para object');
  }
}

/**
 * Lê o corpo do pedido para o tipo `t`. Devolve o valor, ou lança
 * `ErroDoLeitor` (a sintaxe) ou `ErroDeConversao` (o tipo).
 */
export function deJson(ex: Executor, texto: string, t: Tipo, opcoes: { estrito?: boolean } = {}): Valor {
  const c = new Conversor(ex, texto);
  c.estrito = !!opcoes.estrito;
  const p = c.pedir();
  const v = c.valor(p, t, '$');
  /* Depois do valor, só espaço: `{"id":2}x` é erro. */
  c.leitor.proximo();
  return v;
}

export { nom };
