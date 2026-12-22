/**
 * Os dois tipos de padrão do terminal, que se confundem e não se misturam.
 *
 * O **curinga** do shell — `*.txt`, `ficha-??.csv`, `[abc]*` — escolhe nomes
 * de arquivo e casa o `case`. A **expressão regular** do `grep` e do `sed` é
 * outra língua: lá o `*` repete o que vem antes, e o `.` é qualquer
 * caractere. `grep *.txt` não procura arquivos terminados em .txt: o shell
 * troca o curinga pelos nomes antes, e o grep recebe o primeiro nome como
 * expressão. É o engano que o requisito 5 existe para desfazer, e por isso
 * as duas traduções moram juntas e são escritas uma vez.
 *
 * A expressão do grep é POSIX, e não a do JavaScript. Na básica (a padrão)
 * `+`, `?`, `|`, `(` e `{` são letras comuns, e só viram operador com a barra
 * na frente; na estendida (`grep -E`) é o contrário. `\d` não existe em
 * nenhuma das duas — é `[[:digit:]]` ou `[0-9]` —, e quem escreve `\d` no grep
 * procura a letra d.
 */

export class ErroDeRegex extends Error {}

/** As classes por nome, `[:digit:]`, dentro de um colchete. */
const CLASSES: Record<string, string> = {
  alpha: 'A-Za-z', digit: '0-9', alnum: 'A-Za-z0-9', upper: 'A-Z', lower: 'a-z',
  space: ' \\t\\n\\r\\f\\v', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9A-Fa-f',
  cntrl: '\\x00-\\x1f\\x7f', print: ' -~', graph: '!-~', word: 'A-Za-z0-9_',
};

/* Fora do colchete, o hífen não se escapa: com a bandeira u, o JavaScript recusa o escape que não precisa. */
const escaparJs = (c: string) => /[\\^$.*+?()[\]{}|/]/.test(c) ? `\\${c}` : c;

/**
 * Lê um colchete a partir de `i` (que aponta para o `[`) e devolve a classe
 * em JavaScript e o índice depois do `]`, ou `null` se ele não fecha.
 */
function lerColchete(p: string, i: number, curinga: boolean): { js: string; fim: number } | null {
  let j = i + 1;
  let negar = false;
  if (p[j] === '^' || (curinga && p[j] === '!')) { negar = true; j++; }
  let corpo = '';
  let primeiro = true;
  while (j < p.length) {
    const c = p[j];
    if (c === ']' && !primeiro) return { js: `[${negar ? '^' : ''}${corpo}]`, fim: j + 1 };
    primeiro = false;
    if (c === '[' && p[j + 1] === ':') {
      const k = p.indexOf(':]', j + 2);
      if (k < 0) return null;
      const nome = p.slice(j + 2, k);
      if (!(nome in CLASSES)) throw new ErroDeRegex('Invalid character class name');
      corpo += CLASSES[nome];
      j = k + 2;
      continue;
    }
    if (c === '\\' && curinga) { corpo += escaparJs(p[j + 1] ?? '\\'); j += 2; continue; }
    if (c === '-' && corpo && p[j + 1] !== ']') { corpo += '-'; j++; continue; }
    corpo += c === '\\' ? '\\\\' : /[\]^[]/.test(c) ? `\\${c}` : c;
    j++;
  }
  return null;
}

/** O curinga do shell como expressão regular do JavaScript, casando a palavra inteira. */
export function curingaParaRegex(padrao: string, literal: boolean[] = []): string {
  let r = '';
  for (let i = 0; i < padrao.length; i++) {
    const c = padrao[i];
    if (literal[i]) { r += escaparJs(c); continue; }
    if (c === '*') { r += '[\\s\\S]*'; continue; }
    if (c === '?') { r += '[\\s\\S]'; continue; }
    if (c === '[') {
      const col = lerColchete(padrao, i, true);
      if (col) { r += col.js; i = col.fim - 1; continue; }
      r += '\\['; continue;
    }
    if (c === '\\') { r += escaparJs(padrao[i + 1] ?? '\\'); i++; continue; }
    r += escaparJs(c);
  }
  return r;
}

export function casaCuringa(texto: string, padrao: string, literal: boolean[] = []): boolean {
  return new RegExp(`^${curingaParaRegex(padrao, literal)}$`, 'u').test(texto);
}

/** Tem curinga de verdade? Sem nenhum, o shell nem procura arquivo. */
export function temCuringa(padrao: string, literal: boolean[] = []): boolean {
  for (let i = 0; i < padrao.length; i++) {
    if (literal[i]) continue;
    const c = padrao[i];
    if (c === '\\') { i++; continue; }
    if (c === '*' || c === '?') return true;
    if (c === '[' && lerColchete(padrao, i, true)) return true;
  }
  return false;
}

/**
 * A expressão POSIX como expressão do JavaScript.
 *
 * `estendida` é o `-E` do grep e do sed, e o `=~` do `[[`. As mensagens de
 * erro são as do glibc, porque é ele que o grep chama para compilar.
 */
export function posixParaJs(p: string, estendida: boolean): string {
  let r = '';
  let grupos = 0;
  const abertos: number[] = [];
  /* Onde um quantificador cairia: no começo, ou logo depois de ( ou |, ele é letra. */
  let podeQuantificar = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    const prox = p[i + 1];
    const abre = estendida ? c === '(' : c === '\\' && prox === '(';
    const fecha = estendida ? c === ')' : c === '\\' && prox === ')';
    const barra = estendida ? c === '|' : c === '\\' && prox === '|';
    const chave = estendida ? c === '{' : c === '\\' && prox === '{';
    const mais = estendida ? c === '+' : c === '\\' && prox === '+';
    const interr = estendida ? c === '?' : c === '\\' && prox === '?';
    if (abre) { grupos++; abertos.push(grupos); r += '('; if (!estendida) i++; podeQuantificar = false; continue; }
    if (fecha) {
      if (!abertos.length) {
        if (estendida) { r += '\\)'; podeQuantificar = true; continue; }
        throw new ErroDeRegex('Unmatched ) or \\)');
      }
      abertos.pop(); r += ')'; if (!estendida) i++; podeQuantificar = true; continue;
    }
    if (barra) { r += '|'; if (!estendida) i++; podeQuantificar = false; continue; }
    if (chave) {
      const resto = p.slice(estendida ? i + 1 : i + 2);
      const m = (estendida ? /^(\d*)(,?)(\d*)\}/ : /^(\d*)(,?)(\d*)\\\}/).exec(resto);
      if (!m || (!m[1] && !m[3] && !m[2])) {
        if (estendida) { r += '\\{'; podeQuantificar = true; continue; }
        throw new ErroDeRegex(m ? 'Invalid content of \\{\\}' : 'Unmatched \\{');
      }
      if (m[1] && m[3] && Number(m[3]) < Number(m[1])) throw new ErroDeRegex('Invalid content of \\{\\}');
      if (!podeQuantificar) {
        if (estendida) throw new ErroDeRegex('Invalid preceding regular expression');
        r += '\\{'; i++; podeQuantificar = true; continue;
      }
      r += `{${m[1] || '0'}${m[2]}${m[3]}}`;
      i += (estendida ? 1 : 2) + m[0].length - 1;
      continue;
    }
    if (mais || interr) {
      if (!podeQuantificar) { r += escaparJs(estendida ? c : prox); if (!estendida) i++; podeQuantificar = true; continue; }
      r += mais ? '+' : '?'; if (!estendida) i++; continue;
    }
    if (c === '*') {
      if (!podeQuantificar) { r += '\\*'; podeQuantificar = true; continue; }
      r += '*'; continue;
    }
    if (c === '^') {
      /* Na básica, ^ só é âncora no começo; na estendida, em qualquer lugar. */
      if (estendida || i === 0 || r.endsWith('(') || r.endsWith('|')) { r += '^'; podeQuantificar = false; continue; }
      r += '\\^'; podeQuantificar = true; continue;
    }
    if (c === '$') {
      if (estendida || i === p.length - 1 || (!estendida && (p.startsWith('\\)', i + 1) || p.startsWith('\\|', i + 1)))) { r += '$'; podeQuantificar = false; continue; }
      r += '\\$'; podeQuantificar = true; continue;
    }
    if (c === '.') { r += '.'; podeQuantificar = true; continue; }
    if (c === '[') {
      const col = lerColchete(p, i, false);
      if (!col) throw new ErroDeRegex(i === p.length - 1 ? 'Invalid regular expression' : 'Unmatched [, [^, [:, [., or [=');
      r += col.js; i = col.fim - 1; podeQuantificar = true; continue;
    }
    if (c === '\\') {
      if (prox === undefined) throw new ErroDeRegex('Trailing backslash');
      i++;
      if (/[1-9]/.test(prox)) {
        if (Number(prox) > grupos) throw new ErroDeRegex('Invalid back reference');
        r += `\\${prox}`; podeQuantificar = true; continue;
      }
      const especiais: Record<string, string> = { w: '[A-Za-z0-9_]', W: '[^A-Za-z0-9_]', s: '\\s', S: '\\S', b: '\\b', B: '\\B', '<': '\\b(?=\\w)', '>': '\\b(?<=\\w)' };
      if (prox in especiais) { r += especiais[prox]; podeQuantificar = !'bB<>'.includes(prox); continue; }
      r += escaparJs(prox); podeQuantificar = true; continue;
    }
    if (estendida && (c === '{' || c === '}')) { r += `\\${c}`; podeQuantificar = true; continue; }
    r += escaparJs(c);
    podeQuantificar = true;
  }
  if (abertos.length) throw new ErroDeRegex(estendida ? 'Unmatched ( or \\(' : 'Unmatched ( or \\(');
  return r;
}

export function regexPosix(p: string, estendida: boolean, flags = ''): RegExp {
  return new RegExp(posixParaJs(p, estendida), `u${flags}`);
}
