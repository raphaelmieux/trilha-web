/**
 * O pouco de bash que mexe no ambiente: `export`, `unset`, `echo $NOME`,
 * `env` e `printenv`.
 *
 * Mora fora dos terminais porque três deles o pedem — o do .NET, o do Java e
 * o do Node da CC-BE006 —, e o requisito 4.1 é o mesmo nos três: a chave vai
 * para o ambiente com `export`, e o próximo comando que sobe a API a leva.
 * Duas cópias divergiriam no primeiro ajuste, e o mesmo `export` aceito num
 * laboratório seria recusado no outro.
 */

export interface ResultadoDoShell {
  /** O ambiente novo, quando o comando mexeu nele. */
  ambiente?: Record<string, string>;
  saida: string;
  codigo: number;
}

export const COMANDOS_DE_AMBIENTE = new Set(['export', 'unset', 'echo', 'env', 'printenv']);

export function comandoDeAmbiente(linha: string, ambiente: Record<string, string>): ResultadoDoShell {
  const saida = (s: string, codigo = 0): ResultadoDoShell => ({ saida: s, codigo });
  const [cmd, ...resto] = linha.trim().split(/\s+/);
  const tirarAspas = (v: string) => v.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  if (cmd === 'export') {
    if (!resto.length) return saida(Object.entries(ambiente).map(([k, v]) => `declare -x ${k}="${v}"\n`).join(''));
    const novo = { ...ambiente };
    for (const r of resto) {
      const i = r.indexOf('=');
      const nome = i < 0 ? r : r.slice(0, i);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(nome)) return saida(`bash: export: \`${r}': não é um identificador válido\n`, 1);
      if (i >= 0) novo[nome] = tirarAspas(r.slice(i + 1));
    }
    return { ambiente: novo, saida: '', codigo: 0 };
  }
  if (cmd === 'unset') {
    const novo = { ...ambiente };
    for (const r of resto) delete novo[r];
    return { ambiente: novo, saida: '', codigo: 0 };
  }
  if (cmd === 'echo') return saida(`${resto.join(' ').replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_m, n: string) => ambiente[n] ?? '')}\n`);
  if (cmd === 'printenv' && resto.length) {
    const achados = resto.filter(n => n in ambiente);
    return saida(achados.map(n => `${ambiente[n]}\n`).join(''), achados.length === resto.length ? 0 : 1);
  }
  return saida(Object.entries(ambiente).map(([k, v]) => `${k}=${v}\n`).join(''));
}
