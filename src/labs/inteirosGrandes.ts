/**
 * O inteiro de 64 bits que o número do JavaScript não guarda exato: a conta
 * que o produz perderia os bits de baixo, e os simuladores de C++ e de Go
 * param em vez de responder com ele. Potência de dois grande cabe — o
 * mínimo de 64 bits é exato —, e o djb2 em 64 bits não cabe já no terceiro
 * caractere.
 */
export function naoCabeNoNumero(v: bigint): boolean {
  return BigInt(Number(v)) !== v;
}
