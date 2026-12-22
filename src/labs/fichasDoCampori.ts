/**
 * As fichas do campori grande da CC-SI005: o arquivo que a busca lê, e a
 * lista de nomes que ela procura.
 *
 * São geradas, e não escritas, por um sorteio de semente fixa: o mesmo
 * arquivo em todo computador, todo dia — é dele que saem os números que as
 * tarefas conferem e o tempo que a medição compara. Os nomes se repetem de
 * propósito, como num campori de verdade, e é por isso que a busca devolve
 * uma lista, e não uma ficha.
 *
 * O sorteio usa os bits de cima do gerador: os de baixo de um gerador
 * linear de módulo 2^31 têm período curto, e com eles cada nome caía sempre
 * na mesma unidade.
 */

const NOMES = ['Ana', 'Bruno', 'Carla', 'Davi', 'Elisa', 'Felipe', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Kauã', 'Laura', 'Miguel', 'Nina', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago', 'Valentina', 'Yuri', 'Beatriz', 'Caio', 'Helena', 'Lucas', 'Marina', 'Pedro', 'Clara', 'Enzo', 'Lívia'];
const SOBRENOMES = ['Souza', 'Lima', 'Alves', 'Costa', 'Rocha', 'Dias', 'Melo', 'Pires', 'Gomes', 'Nunes', 'Ribeiro', 'Araújo', 'Barbosa', 'Cardoso', 'Freitas', 'Moura', 'Teixeira', 'Vieira', 'Castro', 'Campos'];
export const UNIDADES_DO_CAMPORI = ['Falcão', 'Águia', 'Tucano', 'Gavião', 'Jaguar', 'Onça', 'Arara', 'Lobo'];

function sorteio(semente: number) {
  let s = semente >>> 0;
  return (n: number) => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 16) % n;
  };
}

export interface Ficha { id: number; nome: string; unidade: string; idade: number }

/** As fichas, de 1 a `n`. */
export function fichasDoCampori(n = 4000, semente = 2026): Ficha[] {
  const r = sorteio(semente);
  const fichas: Ficha[] = [];
  for (let id = 1; id <= n; id++) {
    const nome = `${NOMES[r(NOMES.length)]} ${SOBRENOMES[r(SOBRENOMES.length)]} ${SOBRENOMES[r(SOBRENOMES.length)]}`;
    fichas.push({ id, nome, unidade: UNIDADES_DO_CAMPORI[r(UNIDADES_DO_CAMPORI.length)], idade: 10 + r(6) });
  }
  return fichas;
}

/** O arquivo, com cabeçalho e ponto e vírgula, como a secretaria do campori exporta. */
export function csvDasFichas(fichas: Ficha[]): string {
  return 'id;nome;unidade;idade\n' + fichas.map(f => `${f.id};${f.nome};${f.unidade};${f.idade}`).join('\n') + '\n';
}

/** Os nomes que a busca procura: quatro de cada cinco estão nas fichas, e o quinto não está. */
export function nomesParaBuscar(fichas: Ficha[], n = 2000): string {
  const linhas: string[] = [];
  for (let i = 0; i < n; i++) linhas.push(i % 5 === 4 ? `Ninguém Sobrenome ${i}` : fichas[(i * 7919) % fichas.length].nome);
  return linhas.join('\n') + '\n';
}
