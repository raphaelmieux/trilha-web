/**
 * O `Dockerfile` da CC-IE002, lido como o BuildKit lê.
 *
 * As mensagens de erro são as do Docker 29 — "unknown instruction: COPI (did
 * you mean COPY?)", "WORKDIR requires exactly one argument" —, e o recorte do
 * arquivo que vem com elas também: duas linhas de cada lado da que errou,
 * contando a linha vazia depois da última quebra, como o BuildKit conta.
 *
 * Duas coisas do formato erram calado se escritas do jeito óbvio:
 *
 * - **a forma de shell e a forma JSON são duas coisas.** `CMD ["python",
 *   "app.py"]` roda o Python direto; `CMD python app.py` roda
 *   `/bin/sh -c "python app.py"`, e o BuildKit avisa no fim
 *   (JSONArgsRecommended). E o JSON malformado — sem o colchete de fechar —
 *   não é erro: vira forma de shell, e o contêiner cai com
 *   `/bin/sh: 1: [python,: not found`. É assim no Docker, e é a armadilha;
 * - **ENV, EXPOSE e CMD não são passos.** Eles mudam a configuração da
 *   imagem e não aparecem como `[2/5]` na saída. Só FROM, RUN, COPY, ADD e
 *   WORKDIR contam, e é por isso que o número de passos de um Dockerfile de
 *   oito linhas é cinco.
 */

export type Instrucao =
  | { tipo: 'FROM'; imagem: string; linha: number; texto: string }
  | { tipo: 'RUN'; argv: string[]; shell: boolean; linha: number; texto: string }
  | { tipo: 'CMD' | 'ENTRYPOINT'; argv: string[]; shell: boolean; linha: number; texto: string }
  | { tipo: 'COPY' | 'ADD'; origens: string[]; destino: string; linha: number; texto: string }
  | { tipo: 'WORKDIR'; caminho: string; linha: number; texto: string }
  | { tipo: 'ENV'; pares: [string, string][]; linha: number; texto: string }
  | { tipo: 'EXPOSE'; portas: string[]; linha: number; texto: string }
  | { tipo: 'ARG' | 'LABEL' | 'USER' | 'VOLUME'; resto: string; linha: number; texto: string };

export interface Leitura {
  instrucoes: Instrucao[];
  avisos: string[];
}

export class ErroDoDockerfile {
  constructor(readonly mensagem: string, readonly linha: number) {}
}

const CONHECIDAS = ['ADD', 'ARG', 'CMD', 'COPY', 'ENTRYPOINT', 'ENV', 'EXPOSE', 'FROM', 'HEALTHCHECK', 'LABEL', 'MAINTAINER', 'ONBUILD', 'RUN', 'SHELL', 'STOPSIGNAL', 'USER', 'VOLUME', 'WORKDIR'];

function distancia(a: string, b: string): number {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return m[a.length][b.length];
}

/** O JSON de `CMD [...]`: uma lista de textos. Qualquer outra coisa é forma de shell. */
function lerJson(resto: string): string[] | null {
  const t = resto.trim();
  if (!t.startsWith('[')) return null;
  try {
    const v = JSON.parse(t) as unknown;
    return Array.isArray(v) && v.every(x => typeof x === 'string') ? v : null;
  } catch { return null; }
}

/** Separa por espaço, respeitando aspas: os argumentos do COPY e do EXPOSE. */
function palavras(t: string): string[] {
  const r: string[] = [];
  let atual = '';
  let aspa = '';
  let tem = false;
  for (const ch of t) {
    if (aspa) { if (ch === aspa) aspa = ''; else atual += ch; continue; }
    if (ch === '"' || ch === "'") { aspa = ch; tem = true; continue; }
    if (/\s/.test(ch)) { if (tem || atual) { r.push(atual); atual = ''; tem = false; } continue; }
    atual += ch;
    tem = true;
  }
  if (tem || atual) r.push(atual);
  return r;
}

export function lerDockerfile(texto: string): Leitura {
  const linhas = texto.split('\n');
  const instrucoes: Instrucao[] = [];
  const avisos: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const inicio = i + 1;
    let l = linhas[i];
    if (/^\s*#/.test(l) || !l.trim()) continue;
    while (/\\\s*$/.test(l) && i + 1 < linhas.length) {
      l = l.replace(/\\\s*$/, '');
      i++;
      if (/^\s*#/.test(linhas[i])) continue;
      l += linhas[i];
    }
    const m = /^\s*(\S+)\s*(.*)$/.exec(l);
    if (!m) continue;
    const nome = m[1].toUpperCase();
    const resto = m[2].trim();
    const texto1 = `${nome} ${resto}`.trim();
    if (!CONHECIDAS.includes(nome)) {
      const parecida = CONHECIDAS.find(k => distancia(k, nome) <= 2);
      throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: unknown instruction: ${m[1]}${parecida ? ` (did you mean ${parecida}?)` : ''}`, inicio);
    }
    const exato = (n: number, oQue: string) => {
      const p = palavras(resto);
      if (p.length !== n) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ${nome} requires exactly ${oQue}`, inicio);
      return p;
    };
    switch (nome) {
      case 'FROM': {
        const p = palavras(resto);
        if (!p.length) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: FROM requires either one or three arguments`, inicio);
        instrucoes.push({ tipo: 'FROM', imagem: p[0], linha: inicio, texto: texto1 });
        break;
      }
      case 'RUN': case 'CMD': case 'ENTRYPOINT': {
        if (!resto) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ${nome} requires at least one argument`, inicio);
        const json = lerJson(resto);
        const argv = json ?? ['/bin/sh', '-c', resto];
        if (nome !== 'RUN' && !json) avisos.push(`JSONArgsRecommended: JSON arguments recommended for ${nome} to prevent unintended behavior related to OS signals (line ${inicio})`);
        if (nome === 'RUN') instrucoes.push({ tipo: 'RUN', argv, shell: !json, linha: inicio, texto: texto1 });
        else instrucoes.push({ tipo: nome, argv, shell: !json, linha: inicio, texto: texto1 });
        break;
      }
      case 'COPY': case 'ADD': {
        const json = lerJson(resto);
        const p = json ?? palavras(resto);
        if (p.length < 2) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ${nome} requires at least two arguments, but only one was provided. Destination could not be determined`, inicio);
        instrucoes.push({ tipo: nome, origens: p.slice(0, -1), destino: p[p.length - 1], linha: inicio, texto: texto1 });
        break;
      }
      case 'WORKDIR': {
        const [c] = exato(1, 'one argument');
        instrucoes.push({ tipo: 'WORKDIR', caminho: c, linha: inicio, texto: texto1 });
        break;
      }
      case 'ENV': {
        if (!resto) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ENV must have two arguments`, inicio);
        const pares: [string, string][] = [];
        if (!/^[^\s=]+=/.test(resto)) {
          const k = resto.indexOf(' ');
          if (k < 0) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ENV must have two arguments`, inicio);
          pares.push([resto.slice(0, k), resto.slice(k + 1).trim()]);
        } else {
          for (const w of palavras(resto)) {
            const j = w.indexOf('=');
            if (j <= 0) throw new ErroDoDockerfile(`dockerfile parse error on line ${inicio}: ENV names can not be blank`, inicio);
            pares.push([w.slice(0, j), w.slice(j + 1)]);
          }
        }
        instrucoes.push({ tipo: 'ENV', pares, linha: inicio, texto: texto1 });
        break;
      }
      case 'EXPOSE': {
        const p = palavras(resto);
        instrucoes.push({ tipo: 'EXPOSE', portas: p.map(x => (x.includes('/') ? x : `${x}/tcp`)), linha: inicio, texto: texto1 });
        break;
      }
      case 'ARG': case 'LABEL': case 'USER': case 'VOLUME':
        instrucoes.push({ tipo: nome, resto, linha: inicio, texto: texto1 });
        break;
      default:
        throw new ErroDoDockerfile(`[simulador] a instrução ${nome} existe no Dockerfile de verdade, mas não neste laboratório`, inicio);
    }
  }
  if (!instrucoes.length) throw new ErroDoDockerfile('the Dockerfile cannot be empty', 0);
  if (instrucoes[0].tipo !== 'FROM' && instrucoes[0].tipo !== 'ARG') {
    throw new ErroDoDockerfile(`no build stage in current context`, instrucoes[0].linha);
  }
  return { instrucoes, avisos };
}

/** O recorte do arquivo que o BuildKit mostra em volta da linha que errou. */
export function recorte(nomeDoArquivo: string, texto: string, linha: number): string {
  const linhas = texto.split('\n');
  const total = linhas.length;
  const ini = Math.max(1, linha - 2);
  const fim = Math.min(total, linha + 2);
  const larg = String(fim).length < 2 ? 2 : String(fim).length;
  let r = `${nomeDoArquivo}:${linha}\n--------------------\n`;
  for (let n = ini; n <= fim; n++) {
    r += `${String(n).padStart(larg + 2)} | ${n === linha ? '>>>' : '   '} ${linhas[n - 1]}\n`;
  }
  return `${r}--------------------\n`;
}
