/**
 * O caminho de uma rota do Express 5, lido como o `path-to-regexp` 8 lê.
 *
 * O Express 5 trocou a sintaxe de caminho, e é a troca que mais quebra
 * programa copiado de tutorial antigo: `app.get('*', ...)` e `/:id?` eram
 * válidos no Express 4 e hoje derrubam o servidor antes de ele ouvir, com
 * `Missing parameter name` e `Unexpected ?`. Imitar a sintaxe antiga aqui
 * ensinaria um programa que não sobe no computador do clube. As mensagens
 * são as do pacote, palavra por palavra, e `servidorDeVerdade.test.ts`
 * confere.
 *
 * O que se aceita: texto, `:nome` (um segmento), `*nome` (um ou mais
 * segmentos, devolvidos como lista) e `{...}` (um pedaço opcional). As
 * rotas são insensíveis a maiúsculas e aceitam a barra no fim, que é o
 * padrão do roteador do Express.
 */

/* O nome continua TypeError, como no pacote: é o terminal que escreve
   "PathError [TypeError]", porque a classe e o nome discordam. */
export class PathError extends TypeError {}

type Token =
  | { tipo: 'texto'; valor: string }
  | { tipo: 'param'; nome: string }
  | { tipo: 'curinga'; nome: string }
  | { tipo: 'grupo'; tokens: Token[] };

const DOCS = 'visit https://git.new/pathToRegexpError for info';
const COMECO_DE_NOME = /[$_\p{ID_Start}]/u;
const MEIO_DE_NOME = /[$‌‍\p{ID_Continue}]/u;
const RESERVADOS = new Set(['(', ')', '[', ']', '?', '+', '!']);

function erro(texto: string, caminho: string) {
  return new PathError(`${texto}: ${caminho}; ${DOCS}`);
}

/** Lê o caminho em pedaços, ou lança o erro que o Express lançaria ao registrar a rota. */
export function lerCaminho(caminho: string): Token[] {
  let i = 0;
  const ler = (dentroDeGrupo: boolean): Token[] => {
    const tokens: Token[] = [];
    let texto = '';
    const fecharTexto = () => { if (texto) { tokens.push({ tipo: 'texto', valor: texto }); texto = ''; } };
    while (i < caminho.length) {
      const c = caminho[i];
      if (c === '\\') { texto += caminho[i + 1] ?? ''; i += 2; continue; }
      if (c === ':' || c === '*') {
        const inicio = i;
        i++;
        let nome = '';
        if (caminho[i] === '"') {
          i++;
          while (i < caminho.length && caminho[i] !== '"') { nome += caminho[i] === '\\' ? caminho[++i] : caminho[i]; i++; }
          if (caminho[i] !== '"') throw erro(`Unterminated quote at index ${inicio + 1}`, caminho);
          i++;
        } else if (i < caminho.length && COMECO_DE_NOME.test(caminho[i])) {
          nome += caminho[i++];
          while (i < caminho.length && MEIO_DE_NOME.test(caminho[i])) nome += caminho[i++];
        }
        if (!nome) throw erro(`Missing parameter name at index ${inicio + 1}`, caminho);
        fecharTexto();
        tokens.push(c === ':' ? { tipo: 'param', nome } : { tipo: 'curinga', nome });
        continue;
      }
      if (c === '{') {
        i++;
        fecharTexto();
        tokens.push({ tipo: 'grupo', tokens: ler(true) });
        continue;
      }
      if (c === '}') {
        if (!dentroDeGrupo) throw erro(`Unexpected } at index ${i}`, caminho);
        i++;
        fecharTexto();
        return tokens;
      }
      if (RESERVADOS.has(c)) throw erro(`Unexpected ${c} at index ${i}`, caminho);
      texto += c;
      i++;
    }
    if (dentroDeGrupo) throw erro(`Unexpected END at index ${i}, expected }`, caminho);
    fecharTexto();
    return tokens;
  };
  return ler(false);
}

const escapar = (s: string) => s.replace(/[.*+?^${}()[\]|/\\]/g, '\\$&');

function paraRegex(tokens: Token[], nomes: { nome: string; curinga: boolean }[]): string {
  return tokens.map(t => {
    if (t.tipo === 'texto') return escapar(t.valor);
    if (t.tipo === 'param') { nomes.push({ nome: t.nome, curinga: false }); return '([^/]+?)'; }
    if (t.tipo === 'curinga') { nomes.push({ nome: t.nome, curinga: true }); return '([\\s\\S]+)'; }
    return `(?:${paraRegex(t.tokens, nomes)})?`;
  }).join('');
}

export interface Casamento {
  /** O pedaço do caminho que casou — para o `use`, é o prefixo que sai do `req.url`. */
  caminho: string;
  params: Record<string, string | string[]>;
}

export type Casador = (caminho: string) => Casamento | false;

/**
 * Compila o caminho. `fim` é falso no `app.use`, que casa pelo prefixo — e o
 * prefixo só vale até uma barra, senão `/membros` casaria `/membrosx`.
 */
export function compilarCaminho(caminho: string, fim: boolean): Casador {
  const nomes: { nome: string; curinga: boolean }[] = [];
  const corpo = paraRegex(lerCaminho(caminho), nomes);
  const re = new RegExp(`^${corpo}${fim ? '(?:/$)?$' : '(?:/(?=$))?(?=/|$)'}`, 'i');
  return (alvo: string) => {
    const m = re.exec(alvo);
    if (!m) return false;
    const params: Record<string, string | string[]> = Object.create(null);
    nomes.forEach((n, k) => {
      const v = m[k + 1];
      if (v === undefined) return;
      params[n.nome] = n.curinga ? v.split('/').map(decodificar) : decodificar(v);
    });
    return { caminho: m[0], params };
  };
}

function decodificar(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    const e = new URIError(`Failed to decode param '${v}'`) as URIError & { status: number; statusCode: number };
    e.status = 400;
    e.statusCode = 400;
    throw e;
  }
}
