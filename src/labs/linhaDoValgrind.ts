/**
 * Um argumento como o Valgrind o escreve na linha "Command:": o espaço e a
 * barra ganham uma barra na frente, e cada byte que não é ASCII imprimível —
 * o tab, cada um dos dois bytes do "ã" — sai como sublinhado. "Kauã" vira
 * "Kau__". As aspas passam como estão.
 */
export function argumentoNaLinhaDoValgrind(a: string): string {
  let r = '';
  for (const b of new TextEncoder().encode(a)) {
    if (b === 32) r += '\\ ';
    else if (b === 92) r += '\\\\';
    else if (b < 32 || b > 126) r += '_';
    else r += String.fromCharCode(b);
  }
  return r;
}

