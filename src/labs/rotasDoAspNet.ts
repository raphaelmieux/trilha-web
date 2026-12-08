/**
 * O molde de rota do ASP.NET Core: `/membros/{id:int}`, `/busca/{termo?}`.
 *
 * Não é o roteador do Express. Lá a primeira rota que casa responde, e a
 * ordem do arquivo decide; aqui todas as que casam são comparadas e ganha a
 * **mais específica** — o pedaço escrito vence o parâmetro com restrição,
 * que vence o parâmetro sem ela. É por isso que `/membros/ativos` e
 * `/membros/{id}` convivem em qualquer ordem. Duas igualmente específicas
 * para o mesmo método não se resolvem: é o `AmbiguousMatchException`.
 *
 * O pedaço escrito casa sem diferença de maiúscula, e a barra do fim não
 * conta — `/MEMBROS/` acha `/membros`. A restrição que não casa deixa a rota
 * de fora, e o pedido cai no 404: `{id:int}` com "abc" não chega a ser um
 * erro de conversão.
 */

export type PedacoDaRota =
  | { k: 'texto'; v: string }
  | { k: 'param'; nome: string; restricoes: string[]; opcional: boolean; tudo: boolean; padrao?: string };

export interface MoldeDeRota {
  texto: string;
  pedacos: PedacoDaRota[];
}

export class RotaInvalida extends Error {}

const RESTRICOES = new Set(['int', 'long', 'bool', 'double', 'decimal', 'float', 'guid', 'datetime', 'alpha', 'nonfile']);

export function lerMolde(texto: string): MoldeDeRota {
  const limpo = texto.replace(/^~?\/+/, '').replace(/\/+$/, '');
  const pedacos: PedacoDaRota[] = [];
  if (limpo) {
    for (const seg of limpo.split('/')) {
      const m = /^\{(\*{0,2})([A-Za-z_][A-Za-z0-9_]*)((?::[A-Za-z]+(?:\([^)]*\))?)*)(\?)?(?:=([^}]*))?\}$/.exec(seg);
      if (m) {
        const restricoes = m[3] ? m[3].slice(1).split(':') : [];
        for (const r of restricoes) {
          const nome = r.replace(/\(.*$/, '');
          if (!RESTRICOES.has(nome.toLowerCase()) && !/^(min|max|range|minlength|maxlength|length|regex)$/i.test(nome)) {
            throw new RotaInvalida(`The constraint reference '${nome}' could not be resolved to a type. Register the constraint type with 'Microsoft.AspNetCore.Routing.RouteOptions.ConstraintMap'.`);
          }
        }
        pedacos.push({ k: 'param', nome: m[2], restricoes, opcional: !!m[4], tudo: !!m[1], padrao: m[5] });
      } else if (seg.includes('{') || seg.includes('}')) {
        throw new RotaInvalida(`O simulador não lê o pedaço de rota "${seg}".`);
      } else pedacos.push({ k: 'texto', v: seg });
    }
  }
  return { texto, pedacos };
}

function cumpre(r: string, v: string): boolean {
  const [nome, arg] = [r.replace(/\(.*$/, '').toLowerCase(), /\(([^)]*)\)/.exec(r)?.[1]];
  switch (nome) {
    case 'int': return /^-?\d+$/.test(v) && Math.abs(Number(v)) <= 2147483648 && Number(v) >= -2147483648 && Number(v) <= 2147483647;
    case 'long': return /^-?\d+$/.test(v);
    case 'bool': return /^(true|false)$/i.test(v);
    case 'double': case 'decimal': case 'float': return /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v);
    case 'guid': return /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(v);
    case 'alpha': return /^[a-z]+$/i.test(v);
    case 'min': return /^-?\d+$/.test(v) && Number(v) >= Number(arg);
    case 'max': return /^-?\d+$/.test(v) && Number(v) <= Number(arg);
    case 'range': { const [a, b] = (arg ?? '').split(',').map(Number); return /^-?\d+$/.test(v) && Number(v) >= a && Number(v) <= b; }
    case 'minlength': return v.length >= Number(arg);
    case 'maxlength': return v.length <= Number(arg);
    case 'length': return v.length === Number(arg);
    default: return true;
  }
}

/** Casa o caminho com o molde e devolve os valores dos parâmetros, ou `null`. */
export function casar(molde: MoldeDeRota, caminho: string): Record<string, string> | null {
  const segs = caminho.replace(/^\/+/, '').replace(/\/+$/, '').split('/');
  const valores: Record<string, string> = {};
  let i = 0;
  for (const p of molde.pedacos) {
    if (p.k === 'texto') {
      if (i >= segs.length || decodeURIComponent(segs[i]).toLowerCase() !== p.v.toLowerCase()) return null;
      i++;
      continue;
    }
    if (p.tudo) {
      const resto = segs.slice(i).map(decodeURIComponent).join('/');
      if (resto) valores[p.nome] = resto;
      i = segs.length;
      continue;
    }
    if (i >= segs.length || segs[i] === '') {
      if (p.opcional) continue;
      if (p.padrao !== undefined) { valores[p.nome] = p.padrao; continue; }
      return null;
    }
    const v = decodeURIComponent(segs[i]);
    if (!p.restricoes.every(r => cumpre(r, v))) return null;
    valores[p.nome] = v;
    i++;
  }
  return i === segs.length || (segs.length === 1 && segs[0] === '' && i === 0) ? valores : null;
}

/** A especificidade de cada pedaço: menor é mais específico. */
function peso(p: PedacoDaRota): number {
  if (p.k === 'texto') return 1;
  if (p.tudo) return 5;
  return p.restricoes.length ? 2 : 3;
}

/** Compara dois moldes pela especificidade: negativo quando `a` vence. */
export function compararEspecificidade(a: MoldeDeRota, b: MoldeDeRota): number {
  const n = Math.max(a.pedacos.length, b.pedacos.length);
  for (let i = 0; i < n; i++) {
    const pa = a.pedacos[i];
    const pb = b.pedacos[i];
    if (!pa || !pb) return pa ? -1 : 1;
    const d = peso(pa) - peso(pb);
    if (d) return d;
  }
  return 0;
}
