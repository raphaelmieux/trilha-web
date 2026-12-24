/*
 * A regra da senha da plataforma, num lugar só.
 *
 * Quem a faz valer de verdade é o Supabase Auth: o `supabase.yml` grava estes
 * mesmos números nas configurações do projeto, e o servidor recusa a senha que
 * não os cumpre, venha ela da tela de cadastro, da troca no perfil ou de alguém
 * chamando a API direto. A tela confere antes só para dizer o que falta em
 * português e na hora, sem esperar o servidor responder em inglês.
 *
 * Por isso as duas pontas são conferidas uma contra a outra em
 * `regraDaSenha.test.ts`: uma tela que pedisse 8 com o servidor pedindo 9
 * aceitaria a senha de oito e mostraria o erro do servidor logo depois.
 */

/** Tamanho mínimo, em caracteres. É o `password_min_length` do Supabase. */
export const SENHA_MINIMA = 9;

/**
 * O teto do bcrypt, que o Supabase conta em bytes. Acima dele o servidor
 * recusa, então a tela conta do mesmo jeito: "ação" ocupa seis bytes.
 */
export const SENHA_MAXIMA_EM_BYTES = 72;

/**
 * O `password_required_characters` do Supabase: cada grupo separado por dois
 * pontos precisa aparecer pelo menos uma vez. É a opção "Letters and digits"
 * do painel, escrita como a API a aceita — a lista é fechada, e qualquer outra
 * grafia é recusada.
 */
export const CARACTERES_EXIGIDOS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789';

/** O que se escreve perto do campo, antes de alguém errar. */
export const DICA_DA_SENHA = `Pelo menos ${SENHA_MINIMA} caracteres, com letras e números.`;

/**
 * O que falta na senha, em português, ou `null` quando ela serve.
 *
 * As letras são as de A a Z, sem acento, porque é o que o servidor procura:
 * uma senha só com "é" e números seria aceita aqui e recusada lá.
 */
export function problemaDaSenha(senha: string): string | null {
  if (senha.length < SENHA_MINIMA) {
    return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres. Esta tem ${senha.length}.`;
  }
  if (new TextEncoder().encode(senha).length > SENHA_MAXIMA_EM_BYTES) {
    return `A senha ficou comprida demais. Use até ${SENHA_MAXIMA_EM_BYTES} caracteres (letra com acento conta como dois).`;
  }
  if (!/[A-Za-z]/.test(senha)) {
    return /\p{L}/u.test(senha)
      ? 'Ponha pelo menos uma letra sem acento: letra com acento não conta.'
      : 'A senha precisa ter pelo menos uma letra.';
  }
  if (!/[0-9]/.test(senha)) {
    return 'A senha precisa ter pelo menos um número.';
  }
  return null;
}
