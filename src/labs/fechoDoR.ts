import type { PacoteDoR } from '../../scripts/pacotesDoR.mjs';

/**
 * Os pacotes da lista que as raízes pedem, elas inclusive, na ordem da lista.
 *
 * Mora fora de `pacotesDoR.mjs` porque quem chama é o navegador, e aquele
 * arquivo é da build: ele importa o `fs` e o `crypto` do Node.
 */
export function fechoNaLista(pacotes: PacoteDoR[], raizes: string[]): PacoteDoR[] {
  const porNome = new Map(pacotes.map(p => [p.nome, p]));
  const vistos = new Set<string>();
  const pilha = [...raizes];
  while (pilha.length) {
    const nome = pilha.pop()!;
    if (vistos.has(nome)) continue;
    const p = porNome.get(nome);
    if (!p) throw new Error(`a lista de pacotes do R não tem ${nome}`);
    vistos.add(nome);
    pilha.push(...p.depende);
  }
  return pacotes.filter(p => vistos.has(p.nome));
}
