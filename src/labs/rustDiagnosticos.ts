import type { DiagnosticoRust, Fonte, Rotulo, Trecho, Troca } from './rustLexico';

/**
 * O texto que o rustc 1.97 escreve para cada diagnóstico, num terminal sem
 * cor.
 *
 * O desenho é o do emissor do rustc: a calha com o número da linha alinhado
 * pela largura do maior número que aparece, o `^` embaixo do trecho principal
 * e o `-` embaixo dos outros. Quando há mais de um rótulo na mesma linha, o
 * que fica mais à direita e não esbarra em ninguém escreve o texto na própria
 * linha do sublinhado; os outros descem por uma barra `|` até uma fileira
 * própria. A regra que decide quem desce é a do `render_source_line` do
 * rustc, transcrita com os nomes dela trocados, porque é ela que dá o desenho
 * exato — uma regra parecida acerta os casos fáceis e erra o terceiro rótulo.
 *
 * Entre duas linhas com rótulo, uma linha sem rótulo no meio aparece; duas ou
 * mais viram `...`.
 */

interface Anotacao { ini: number; fim: number; texto: string; primario: boolean }

const largura = (s: string) => Array.from(s).length;

function sobrepoe(a: Anotacao, b: Anotacao, folga: number): boolean {
  return (b.ini <= a.ini && a.ini < b.fim + folga) || (a.ini <= b.ini && b.ini < a.fim + folga);
}

/** As fileiras embaixo de uma linha do código, sem a calha. */
function desenharLinha(anots: Anotacao[]): string[] {
  const temTexto = (a: Anotacao) => a.texto !== '';
  const ord = [...anots].sort((a, b) => b.ini - a.ini);
  const posicoes: [number, Anotacao][] = [];
  let altura = 0;
  let p = 0;
  for (let i = 0; i < ord.length; i++) {
    const a = ord[i];
    for (let j = i + 1; j < ord.length; j++) {
      const n = ord[j];
      if (sobrepoe(n, a, 0) && temTexto(a) && p === 0) {
        if (n.ini === a.ini && n.fim === a.fim && !temTexto(n)) continue;
        p++;
        break;
      }
    }
    posicoes.push([p, a]);
    for (let j = i + 1; j < ord.length; j++) {
      const n = ord[j];
      const l = temTexto(n) ? largura(n.texto) + 2 : 0;
      if ((sobrepoe(n, a, l) && temTexto(a) && temTexto(n)) || (sobrepoe(n, a, l) && n.fim <= a.fim && temTexto(n) && p === 0)) {
        p++;
        break;
      }
    }
    altura = Math.max(altura, p);
  }
  if (altura !== 0) altura++;
  const fileiras: string[][] = Array.from({ length: altura + 1 }, () => []);
  const pinta = (f: number, c: number, s: string) => {
    const fil = fileiras[f] ?? (fileiras[f] = []);
    Array.from(s).forEach((ch, k) => { while (fil.length < c + k) fil.push(' '); fil[c + k] = ch; });
  };
  for (const [pos0, a] of posicoes) {
    const pos = pos0 + 1;
    if (pos > 1 && temTexto(a)) for (let f = 0; f < pos; f++) pinta(f, a.ini, '|');
  }
  for (const [pos0, a] of posicoes) {
    if (!temTexto(a)) continue;
    if (pos0 === 0) pinta(0, a.fim + 1, a.texto);
    else pinta(pos0 + 1, a.ini, a.texto);
  }
  const porTamanho = [...posicoes].sort((x, y) => (y[1].fim - y[1].ini) - (x[1].fim - x[1].ini) || Number(x[1].primario) - Number(y[1].primario));
  for (const [, a] of porTamanho) {
    for (let c = a.ini; c < a.fim; c++) pinta(0, c, a.primario ? '^' : '-');
  }
  return fileiras.map(f => f.join('').replace(/\s+$/, ''));
}

function anotacoesPorLinha(f: Fonte, rotulos: Rotulo[]): Map<number, Anotacao[]> {
  const m = new Map<number, Anotacao[]>();
  for (const r of rotulos) {
    const lin = f.linhaDe(r.trecho.lo);
    const ini = f.colunaDe(r.trecho.lo) - 1;
    const linFim = f.linhaDe(Math.max(r.trecho.lo, r.trecho.hi - 1));
    let fim = linFim === lin ? f.colunaDe(r.trecho.hi - 1) : largura(f.linha(lin));
    if (r.trecho.hi <= r.trecho.lo) fim = ini + 1;
    else if (linFim === lin) fim = f.colunaDe(r.trecho.hi - 1);
    const lista = m.get(lin) ?? [];
    lista.push({ ini, fim: Math.max(fim, ini + 1), texto: r.texto, primario: !!r.primario });
    m.set(lin, lista);
  }
  return m;
}

function digitos(n: number) { return String(n).length; }

/**
 * As linhas de uma sugestão: o código como fica, e `+` embaixo do que entrou.
 * O começo e o fim comuns ao que sai e ao que entra não contam como troca —
 * trocar `totl` por `total` desenha um `+` só, embaixo do "a".
 */
function linhasDaSugestao(f: Fonte, trocas: Troca[]): { lin: number; texto: string; marcas: string; troca: boolean }[] {
  const porLinha = new Map<number, Troca[]>();
  for (const t of trocas) {
    const lin = f.linhaDe(t.trecho.lo);
    porLinha.set(lin, [...(porLinha.get(lin) ?? []), t]);
  }
  const saida: { lin: number; texto: string; marcas: string; troca: boolean }[] = [];
  for (const lin of [...porLinha.keys()].sort((a, b) => a - b)) {
    const original = Array.from(f.linha(lin));
    const ts = porLinha.get(lin)!.sort((a, b) => a.trecho.lo - b.trecho.lo);
    const ini = f.inicios[lin - 1];
    let texto = '';
    let marcas = '';
    let pos = 0;
    let troca = false;
    for (const t of ts) {
      const a = t.trecho.lo - ini;
      const b = t.trecho.hi - ini;
      const antes = original.slice(pos, a).join('');
      texto += antes; marcas += ' '.repeat(largura(antes));
      const sai = original.slice(a, b);
      const entra = Array.from(t.por);
      let p = 0;
      while (p < sai.length && p < entra.length && sai[p] === entra[p]) p++;
      let q = 0;
      while (q < sai.length - p && q < entra.length - p && sai[sai.length - 1 - q] === entra[entra.length - 1 - q]) q++;
      const meioSai = sai.length - p - q;
      const meioEntra = entra.length - p - q;
      if (meioSai > 0) troca = true;
      texto += t.por;
      // o rustc não sublinha o espaço do fim de uma inserção: `&'a str` marca só o `'a`
      const meio = entra.slice(p, entra.length - q);
      let brancos = 0;
      let antesBranco = 0;
      if (meioSai === 0) {
        while (brancos < meio.length && /\s/.test(meio[meio.length - 1 - brancos])) brancos++;
        while (antesBranco < meio.length - brancos && /\s/.test(meio[antesBranco])) antesBranco++;
      }
      marcas += ' '.repeat(p + antesBranco) + (meioSai === 0 ? '+' : '~').repeat(meioEntra - brancos - antesBranco) + ' '.repeat(brancos + q);
      pos = b;
    }
    texto += original.slice(pos).join('');
    saida.push({ lin, texto, marcas: marcas.replace(/\s+$/, ''), troca });
  }
  return saida;
}

function linhasDosRotulos(f: Fonte, rotulos: Rotulo[], w: number): string[] {
  const out: string[] = [];
  const porLinha = anotacoesPorLinha(f, rotulos);
  const linhas = [...porLinha.keys()].sort((a, b) => a - b);
  const calha = ' '.repeat(w);
  let anterior = 0;
  for (const lin of linhas) {
    if (anterior) {
      if (lin - anterior === 2) out.push(`${String(anterior + 1).padStart(w)} | ${f.linha(anterior + 1)}`.replace(/\s+$/, ''));
      else if (lin - anterior > 2) out.push('...');
    }
    out.push(`${String(lin).padStart(w)} | ${f.linha(lin)}`.replace(/\s+$/, ''));
    for (const fil of desenharLinha(porLinha.get(lin)!)) out.push(`${calha} |${fil ? ' ' + fil : ''}`);
    anterior = lin;
  }
  return out;
}

const linhasDe = (f: Fonte, rs: Rotulo[]) => rs.map(r => f.linhaDe(r.trecho.lo));

export function textoDoDiagnostico(d: DiagnosticoRust, fontes: Map<string, Fonte>, caminho: (arq: string) => string = a => a): string {
  const cab = `${d.nivel}${d.codigo ? `[${d.codigo}]` : ''}: ${d.msg}`;
  if (!d.rotulos.length) {
    return `${cab}\n${d.filhos.map(n => `  = ${n.nivel}: ${n.msg}`).join('\n')}${d.filhos.length ? '\n' : ''}`;
  }
  const prim = d.rotulos.find(r => r.primario) ?? d.rotulos[0];
  const f = fontes.get(prim.trecho.arq)!;
  const fonteDe = (t: Trecho) => fontes.get(t.arq) ?? f;
  const todas: number[] = [...linhasDe(f, d.rotulos)];
  for (const c of d.filhos) {
    if (c.rotulos) todas.push(...c.rotulos.map(r => fonteDe(r.trecho).linhaDe(r.trecho.lo)));
    if (c.trocas) todas.push(...c.trocas.map(t => fonteDe(t.trecho).linhaDe(t.trecho.lo)));
    if (c.linhas) todas.push(fonteDe(c.linhas.trecho).linhaDe(c.linhas.trecho.lo) + c.linhas.texto.length - 1);
  }
  const w = digitos(Math.max(...todas, 1));
  const calha = ' '.repeat(w);
  const out: string[] = [cab];
  out.push(`${calha}--> ${caminho(prim.trecho.arq)}:${f.linhaDe(prim.trecho.lo)}:${f.colunaDe(prim.trecho.lo)}`);
  out.push(`${calha} |`);
  out.push(...linhasDosRotulos(f, d.rotulos, w));
  if (d.filhos.length) out.push(`${calha} |`);
  for (const c of d.filhos) {
    if (c.pronto) { out.push(...c.pronto.map(l => l.replace(/^\{calha\}/, calha).replace(/^\{n:(\d+)\}/, (_, n: string) => n.padStart(w)))); continue; }
    if (c.trocas) {
      out.push(`${c.nivel}: ${c.msg}`);
      out.push(`${calha} |`);
      const fc = fonteDe(c.trocas[0].trecho);
      // linha inteira inserida antes de outra (o `#[derive(Debug)]`): o rustc mostra a nova com `+` e a de baixo renumerada
      if (c.trocas.every(t => t.por.endsWith('\n') && t.trecho.lo === t.trecho.hi)) {
        const t = c.trocas[0];
        const lin = fc.linhaDe(t.trecho.lo);
        const novas = t.por.slice(0, -1).split('\n');
        const recuo = (fc.linha(lin).match(/^\s*/) ?? [''])[0];
        novas.forEach((l, k) => out.push(`${String(lin + k).padStart(w)} + ${recuo}${l}`.replace(/\s+$/, '')));
        out.push(`${String(lin + novas.length).padStart(w)} | ${fc.linha(lin)}`.replace(/\s+$/, ''));
        out.push(`${calha} |`);
        continue;
      }
      const linhas = linhasDaSugestao(fc, c.trocas);
      if (linhas.some(l => l.troca)) {
        for (const l of linhas) {
          out.push(`${String(l.lin).padStart(w)} - ${fc.linha(l.lin)}`.replace(/\s+$/, ''));
          out.push(`${String(l.lin).padStart(w)} + ${l.texto}`.replace(/\s+$/, ''));
        }
        out.push(`${calha} |`);
        continue;
      }
      for (const l of linhas) {
        out.push(`${String(l.lin).padStart(w)} | ${l.texto}`.replace(/\s+$/, ''));
        out.push(`${calha} | ${l.marcas}`);
      }
      continue;
    }
    if (c.linhas) {
      out.push(`${c.nivel}: ${c.msg}`);
      out.push(`${calha} |`);
      const lin0 = fonteDe(c.linhas.trecho).linhaDe(c.linhas.trecho.lo);
      c.linhas.texto.forEach((t, k) => out.push(`${String(lin0 + k).padStart(w)} ~ ${t}`.replace(/\s+$/, '')));
      out.push(`${calha} |`);
      continue;
    }
    if (c.rotulos?.length) {
      const p = c.rotulos.find(r => r.primario) ?? c.rotulos[0];
      const fc = fonteDe(p.trecho);
      out.push(`${c.nivel}: ${c.msg}`);
      out.push(`${calha}--> ${caminho(p.trecho.arq)}:${fc.linhaDe(p.trecho.lo)}:${fc.colunaDe(p.trecho.lo)}`);
      out.push(`${calha} |`);
      out.push(...linhasDosRotulos(fc, c.rotulos, w));
      continue;
    }
    // as linhas seguintes de uma nota alinham com o texto da primeira, como no rustc
    const recuo = ' '.repeat(calha.length + 3 + c.nivel.length + 2);
    out.push(`${calha} = ${c.nivel}: ${c.msg.split('\n').join('\n' + recuo)}`);
  }
  return out.join('\n') + '\n';
}

/** O que o cargo escreve depois dos diagnósticos do rustc. */
export function rodapeDoCargo(diags: DiagnosticoRust[], pacote: string, alvo = `(bin "${pacote}")`, compilou = false): string {
  const erros = diags.filter(d => d.nivel === 'error');
  const avisos = diags.filter(d => d.nivel === 'warning');
  let out = '';
  if (erros.length) {
    const codigos = [...new Set(erros.map(e => e.codigo).filter(Boolean))] as string[];
    const ordenados = [...codigos].sort();
    if (ordenados.length > 1) {
      out += `Some errors have detailed explanations: ${ordenados.join(', ')}.\n`;
      out += `For more information about an error, try \`rustc --explain ${ordenados[0]}\`.\n`;
    } else if (ordenados.length === 1) {
      out += `For more information about this error, try \`rustc --explain ${ordenados[0]}\`.\n`;
    }
  }
  const sAv = (n: number) => `${n} warning${n === 1 ? '' : 's'}`;
  const sugestoes = avisos.reduce((n, d) => n + (d.sugestoes ?? 0), 0);
  const fix = compilou && sugestoes ? ` (run \`cargo fix --bin "${pacote}" -p ${pacote}\` to apply ${sugestoes} suggestion${sugestoes === 1 ? '' : 's'})` : '';
  if (avisos.length) out += `warning: \`${pacote}\` ${alvo} generated ${sAv(avisos.length)}${fix}\n`;
  if (erros.length) {
    out += `error: could not compile \`${pacote}\` ${alvo} due to ${erros.length} previous error${erros.length === 1 ? '' : 's'}${avisos.length ? `; ${sAv(avisos.length)} emitted` : ''}\n`;
  }
  return out;
}
