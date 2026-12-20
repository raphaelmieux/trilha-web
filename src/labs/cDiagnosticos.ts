import type { Diagnostico } from './cLexico';

/**
 * O texto que o gcc 13 escreve para cada diagnóstico, num terminal sem cor e
 * com `LANG=C.UTF-8` — que é o que dá as aspas curvas.
 *
 * O formato é o dele: o cabeçalho "In function ‘main’:" quando a função muda,
 * a linha do código com o número numa calha de cinco colunas, o acento
 * embaixo do começo e o til embaixo do resto. Os rótulos de um aviso de
 * formato descem em escada, da direita para a esquerda, cada um na primeira
 * fileira em que cabe sem encostar no vizinho, como o gcc os arruma.
 */

/**
 * Com `cpp`, vale a regra que o g++ segue e que o simulador de C não
 * precisou: o diagnóstico no mesmo lugar do anterior não repete a linha do
 * código — é o "candidate expects 1 argument" logo abaixo do candidato.
 */
export function textoDosDiagnosticos(diags: Diagnostico[], pasta: Record<string, string>, cpp = false): string {
  const linhasDe = (arq: string) => (pasta[arq] ?? '').split('\n');
  let contexto: string | undefined;
  let out = '';
  let ultimo = '';
  for (const d of diags) {
    if (d.tipo !== 'note') {
      if (d.contexto !== undefined) {
        // C++: o cabeçalho vem pronto, e o do nível de fora é "At global scope".
        const novo = `${d.arq}\u0000${d.contexto}`;
        if (novo !== contexto) {
          if (d.contexto) out += `${d.arq}: ${d.contexto}:\n${d.depoisDoContexto ?? ''}`;
          else if (contexto !== undefined && contexto.split('\u0000')[1] !== '' && d.tipo !== 'fatal error') out += `${d.arq}: At global scope:\n`;
          contexto = novo;
        }
      } else {
        const novo = d.funcao === undefined ? undefined : `${d.arq}\u0000${d.funcao ?? ''}`;
        if (novo !== undefined && novo !== contexto) {
          if (d.funcao) out += `${d.arq}: In function ‘${d.funcao}’:\n`;
          else if (contexto !== undefined && contexto.split('\u0000')[1] !== '' && d.tipo !== 'fatal error') out += `${d.arq}: At top level:\n`;
          contexto = novo;
        }
      }
    }
    if (d.antes) out += d.antes;
    out += `${d.arq}:${d.lin}:${d.col}: ${d.tipo}: ${d.msg}\n`;
    if (d.semLinha) continue;
    const lugar = `${d.arq}:${d.lin}:${d.col}`;
    if (cpp && lugar === ultimo) continue;
    ultimo = lugar;
    const linhas = d.linhaDoCabecalho !== undefined ? Object.assign([] as string[], { [d.lin - 1]: d.linhaDoCabecalho }) : linhasDe(d.arq);
    if (d.incluirNoTopo) {
      out += `  +++ |+${d.incluirNoTopo}\n`;
      out += `${calha(1)}${linhas[0] ?? ''}\n`;
      continue;
    }
    out += `${calha(d.lin)}${linhas[d.lin - 1] ?? ''}\n`;
    if (d.semMarca) continue;
    const marca: string[] = [];
    const pinta = (col: number, larg: number, c: string) => {
      for (let k = 0; k < larg; k++) { while (marca.length < col - 1 + k) marca.push(' '); marca[col - 1 + k] = c; }
    };
    for (const f of d.faixas ?? []) pinta(f.col, Math.max(1, f.larg), '~');
    pinta(d.col, Math.max(1, d.larg), '~');
    pinta(d.col, 1, '^');
    out += `${VAZIA}${marca.join('')}\n`;
    if (d.rotulos?.length) out += rotulos(d.rotulos);
    if (d.conserto) out += `${VAZIA}${' '.repeat(d.conserto.col - 1)}${d.conserto.texto}\n`;
    if (d.proxima) {
      out += `${calha(d.proxima.lin)}${linhas[d.proxima.lin - 1] ?? ''}\n`;
      const t = ' '.repeat(d.proxima.col - 1) + '~'.repeat(d.proxima.larg);
      out += `${VAZIA}${t.padEnd(d.col, ' ')}\n`;
    }
  }
  return out;
}

const VAZIA = '      | ';
const calha = (n: number) => `${String(n).padStart(5, ' ')} | `;

function rotulos(rs: { col: number; texto: string }[]): string {
  const ordem = [...rs].sort((a, b) => b.col - a.col);
  const fileira = new Map<{ col: number; texto: string }, number>();
  const ocupado: { col: number }[][] = [];
  for (const r of ordem) {
    let f = 0;
    while ((ocupado[f] ?? []).some(o => r.col + r.texto.length >= o.col)) f++;
    (ocupado[f] ??= []).push(r);
    fileira.set(r, f);
  }
  const linha = (f: number) => {
    const cs: string[] = [];
    for (const r of [...rs].sort((a, b) => a.col - b.col)) {
      const fr = fileira.get(r)!;
      const txt = f < 0 || fr > f ? '|' : fr === f ? r.texto : '';
      if (!txt) continue;
      while (cs.length < r.col - 1) cs.push(' ');
      for (let k = 0; k < txt.length; k++) cs[r.col - 1 + k] = txt[k];
    }
    return `${VAZIA}${cs.join('').replace(/\s+$/, '')}\n`;
  };
  let s = linha(-1);
  for (let f = 0; f < ocupado.length; f++) s += linha(f);
  return s;
}
