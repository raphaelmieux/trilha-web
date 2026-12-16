/**
 * O que um `.gitignore` diz que não vai para o repositório.
 *
 * Mora sozinho, sem importar nada, porque são dois leitores: o terminal da
 * CC003, que esconde do `git status` e do `git add .` o que está ignorado, e
 * as tarefas da CC-BE006, que conferem que o segredo não seria versionado.
 * Duas leituras do mesmo arquivo divergiriam na primeira linha que uma
 * entendesse e a outra não.
 *
 * O bastante para o que os projetos daqui escrevem: arquivo, pasta (com a
 * barra no fim), `*.ext`, `**` e a barra no começo. A negação com `!` fica de
 * fora, e a linha que a usa é ignorada inteira — melhor deixar de esconder um
 * arquivo do que esconder o que a pessoa pediu para ver.
 */

/** As linhas do .gitignore, em expressões que se testam contra o caminho relativo à raiz. */
export function ignorados(gitignore: string | undefined): RegExp[] {
  return (gitignore ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('!')).map(l => {
    const pasta = l.endsWith('/');
    const ancorada = l.startsWith('/');
    const base = l.replace(/^\//, '').replace(/\/$/, '');
    const re = base.replace(/[.+^${}()|[\]\\]/g, '\\$&').split('**').map(t => t.replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')).join('.*');
    return new RegExp(`${ancorada ? '^' : '(^|/)'}${re}${pasta ? '/' : '(/|$)'}`);
  });
}

/** O caminho, relativo à raiz do repositório, está ignorado? */
export const estaIgnorado = (regras: RegExp[], relativo: string) => regras.some(r => r.test(relativo));
