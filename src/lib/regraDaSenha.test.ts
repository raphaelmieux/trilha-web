import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  CARACTERES_EXIGIDOS, SENHA_MAXIMA_EM_BYTES, SENHA_MINIMA, problemaDaSenha,
} from './regraDaSenha';
import { traduzirErroDeAuth } from './authErrors';

const raiz = join(__dirname, '..', '..');
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8');

describe('problemaDaSenha', () => {
  it('aceita a senha que cumpre a regra, e só no mínimo', () => {
    const certa = 'clube2026'; // nove, com letra e número
    expect(certa).toHaveLength(SENHA_MINIMA);
    expect(problemaDaSenha(certa)).toBeNull();
    expect(problemaDaSenha(certa.slice(1))).toMatch(`pelo menos ${SENHA_MINIMA}`);
  });

  it('recusa a data de aniversário, que é só número', () => {
    expect(problemaDaSenha('140320141')).toMatch(/letra/);
  });

  it('recusa a palavra sem número', () => {
    expect(problemaDaSenha('desbravador')).toMatch(/número/);
  });

  it('não conta letra com acento como letra, porque o servidor não conta', () => {
    expect(problemaDaSenha('ééééé1234')).toMatch(/sem acento/);
    expect(problemaDaSenha('ação12345')).toBeNull();
  });

  it('conta o teto em bytes, como o servidor', () => {
    const cabe = 'a1' + 'x'.repeat(SENHA_MAXIMA_EM_BYTES - 2);
    expect(problemaDaSenha(cabe)).toBeNull();
    // Mesmo número de caracteres, mas "ã" ocupa dois bytes.
    expect(problemaDaSenha(cabe.slice(0, -1) + 'ã')).toMatch(/comprida/);
  });

  it('exige cada grupo que o Supabase exige, e nenhum outro', () => {
    const grupos = CARACTERES_EXIGIDOS.split(':');
    expect(grupos.length).toBeGreaterThan(1);
    const umDeCada = grupos.map(g => g[0]).join('');
    expect(problemaDaSenha(umDeCada.padEnd(SENHA_MINIMA, umDeCada[0]))).toBeNull();
    for (const g of grupos) {
      const semEste = grupos.filter(o => o !== g).map(o => o[0]).join('');
      expect(problemaDaSenha(semEste.padEnd(SENHA_MINIMA, semEste[0])), g).not.toBeNull();
    }
  });
});

describe('a regra é a mesma nas duas pontas', () => {
  it('o supabase.yml grava no projeto o que a tela confere', () => {
    const fluxo = ler('.github/workflows/supabase.yml');
    expect(fluxo.match(/^\s*QUER_MINIMO=(\d+)\s*$/m)?.[1]).toBe(String(SENHA_MINIMA));
    expect(fluxo.match(/^\s*QUER_CARACTERES='([^']*)'\s*$/m)?.[1]).toBe(CARACTERES_EXIGIDOS);
  });

  it('a troca de senha pela pergunta de segurança confere a mesma regra', () => {
    const funcao = ler('supabase/functions/self-reset-password/index.ts');
    expect(funcao.match(/const SENHA_MINIMA = (\d+);/)?.[1]).toBe(String(SENHA_MINIMA));
    expect(funcao).toContain('/[A-Za-z]/.test(senha)');
    expect(funcao).toContain('/[0-9]/.test(senha)');
  });

  it('a senha que a liderança gera cumpre a regra', () => {
    const funcao = ler('supabase/functions/admin-reset-password/index.ts');
    const tamanho = Number(funcao.match(/function generatePassword\(length: number = (\d+)\)/)?.[1]);
    expect(tamanho).toBeGreaterThanOrEqual(SENHA_MINIMA);
    expect(funcao).toMatch(/if \(\/\[A-Za-z\]\/\.test\(result\) && \/\[0-9\]\/\.test\(result\)\) return result;/);
  });

  it('nenhuma tela de senha escreve o mínimo à mão', () => {
    const pastas = ['src/pages', 'src/components'];
    const achados: string[] = [];
    for (const pasta of pastas) {
      for (const nome of readdirSync(join(raiz, pasta), { recursive: true }) as string[]) {
        if (!nome.endsWith('.tsx') || nome.endsWith('.test.tsx')) continue;
        const texto = ler(join(pasta, nome));
        texto.split('\n').forEach((linha, i) => {
          if (/assword/.test(linha) && /minLength=\{\d+\}/.test(linha)) achados.push(`${pasta}/${nome}:${i + 1}`);
        });
      }
    }
    expect(achados).toEqual([]);
  });
});

describe('o erro do servidor sai em português', () => {
  it('junta os dois motivos quando o servidor recusa pelos dois', () => {
    const t = traduzirErroDeAuth(
      `Password should be at least ${SENHA_MINIMA} characters. Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789.`,
    );
    expect(t).toBe(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres, com letras e números.`);
  });

  it('diz só o que falta quando falta uma coisa', () => {
    expect(traduzirErroDeAuth('Password should contain at least one character of each: abc, 012.'))
      .toBe('A senha precisa ter letras e números.');
    expect(traduzirErroDeAuth('Password cannot be longer than 72 characters')).toMatch(/comprida/);
  });
});
