import { ErroDeSintaxeRust, ForaDoSimuladorRust, Fonte, type DiagnosticoRust } from './rustLexico';
import { lerArquivoRust, type ArquivoRust } from './rustSintaxe';
import { BIBLIOTECA_RUST } from './rustBiblioteca';
import { Global, novasAnotacoes, type InfoFn, type Programa, type Local } from './rustAnalisador';
import { Corpo } from './rustVerificador';
import { textoDoDiagnostico, rodapeDoCargo } from './rustDiagnosticos';
import { verificarEmprestimos } from './rustEmprestimo';
import { lintsDoCrate } from './rustLints';

/**
 * O `rustc` do simulador: lê, verifica os tipos, confere os empréstimos e
 * escreve as mensagens na ordem em que o rustc 1.97 as escreve.
 *
 * As fases param umas às outras como no rustc: erro de sintaxe para tudo;
 * erro de nome (E0425, E0106) não impede a verificação de tipos, mas erro de
 * tipo numa função faz o verificador de empréstimo pular aquela função — é
 * por isso que um programa com tipo errado e empréstimo errado mostra só o
 * primeiro, e o segundo aparece depois do conserto. O aviso de código morto
 * só sai num programa sem erro nenhum.
 */

export interface Compilacao {
  ok: boolean;
  diags: DiagnosticoRust[];
  /** O que o rustc escreve (sem as linhas do cargo). */
  texto: string;
  programa?: Programa;
  fontes: Map<string, Fonte>;
  foraDoSimulador?: string;
}


let biblioteca: ArquivoRust | null = null;

export function compilarRust(pasta: Record<string, string>, raiz = 'src/main.rs'): Compilacao {
  const fontes = new Map<string, Fonte>();
  biblioteca ??= lerArquivoRust('<std>', BIBLIOTECA_RUST, true);
  let arquivo: ArquivoRust;
  try {
    arquivo = lerArquivoRust(raiz, pasta[raiz] ?? '');
  } catch (e) {
    if (e instanceof ErroDeSintaxeRust) {
      const f = new Fonte(raiz, pasta[raiz] ?? '');
      fontes.set(raiz, f);
      e.diag.fase = 1;
      return { ok: false, diags: [e.diag], texto: textoDoDiagnostico(e.diag, fontes) + '\n', fontes };
    }
    if (e instanceof ForaDoSimuladorRust) return { ok: false, diags: [], texto: `${e.message}\n`, fontes, foraDoSimulador: e.message };
    throw e;
  }
  fontes.set(raiz, arquivo.fonte);
  const g = new Global();
  g.fontes = fontes;
  let idLocal = 1;
  const proximo = () => idLocal++;
  const anot = novasAnotacoes();
  const fns: InfoFn[] = [];
  const manchadas = new Set<InfoFn>();
  const locais: Local[] = [];
  try {
    g.coletar(biblioteca, true);
    g.fontes.set('<std>', biblioteca.fonte);
    g.coletar(arquivo, false);
    const usuarias: InfoFn[] = [];
    for (const f of g.fns.values()) if (!f.std && f.item?.corpo) usuarias.push(f);
    for (const tr of g.tracos.values()) if (!tr.std) for (const m of tr.metodos.values()) if (m.item?.corpo) usuarias.push(m);
    usuarias.sort((a, b) => a.item!.t.lo - b.item!.t.lo);
    const vistos = new Set<InfoFn>();
    const corpos: Corpo[] = [];
    for (const f of usuarias) {
      if (vistos.has(f)) continue;
      vistos.add(f);
      const c = new Corpo(g, f, anot, proximo);
      c.ordemDaFn = fns.length + 1;
      c.verificar();
      if (c.manchada) manchadas.add(f);
      locais.push(...c.locais);
      fns.push(f);
      corpos.push(c);
    }
    for (const c of corpos) c.conferirExaustividade();
    const principal = g.fns.get('main');
    if (!principal || principal.std) {
      g.erro('E0601', `\`main\` function not found in crate \`${'clube'}\``, [{ trecho: { arq: raiz, lo: arquivo.fonte.letras.length, hi: arquivo.fonte.letras.length }, texto: `consider adding a \`main\` function to \`${raiz}\``, primario: true }], [], 2);
    } else principal.usado = true;
    const programa: Programa = { fns: g.fns, adts: g.adts, tracos: g.tracos, impls: g.impls, anot, u: g.u, tracosDe: g.tracosDe, consts: new Map([...g.consts].map(([k, v]) => [k, { tipo: v.tipo, e: v.e }])), manchadas, locais };
    const temErroAntes = g.diags.some(d => d.nivel === 'error' && d.fase <= 2);
    if (!temErroAntes) g.diags.push(...verificarEmprestimos(programa, fns.filter(f => !manchadas.has(f)), g));
    g.diags.push(...lintsDoCrate(programa, g, arquivo, !g.diags.some(d => d.nivel === 'error')));
    const diags = ordenar(g.diags);
    const ok = !diags.some(d => d.nivel === 'error');
    return { ok, diags, texto: diags.map(d => textoDoDiagnostico(d, fontes) + '\n').join(''), programa: ok ? programa : undefined, fontes };
  } catch (e) {
    if (e instanceof ForaDoSimuladorRust) return { ok: false, diags: [], texto: `${e.message}\n`, fontes, foraDoSimulador: e.message };
    throw e;
  }
}


/** A ordem do rustc: por fase, e dentro da fase na ordem em que apareceram. */
function ordenar(d: DiagnosticoRust[]): DiagnosticoRust[] {
  return d.map((x, i) => ({ x, i })).sort((a, b) => a.x.fase - b.x.fase || (a.x.ordem ?? a.i) - (b.x.ordem ?? b.i)).map(y => y.x);
}

export interface SaidaDoCargo { texto: string; ok: boolean; compilacao: Compilacao }

/** O que o `cargo build` escreve: os diagnósticos e o rodapé. */
export function cargoBuild(pasta: Record<string, string>, pacote = 'clube'): SaidaDoCargo {
  const c = compilarRust(pasta);
  if (c.foraDoSimulador) return { texto: `   Compiling ${pacote} v0.1.0 (/home/desbravador/${pacote})\n${c.texto}`, ok: false, compilacao: c };
  let texto = `   Compiling ${pacote} v0.1.0 (/home/desbravador/${pacote})\n${c.texto}`;
  texto += rodapeDoCargo(c.diags, pacote, undefined, c.ok);
  if (c.ok) texto += '    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s\n';
  return { texto, ok: c.ok, compilacao: c };
}
