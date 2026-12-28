import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  /* O que o copiar-assets gera em public/ é código de outros, montado ou
     copiado: lint ali reprovaria comentários de regra de plugins que não
     carregamos. */
  { ignores: ['dist', 'public/react', 'public/pyodide', 'public/webr', 'public/scratch'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // Supabase query results (joins especially) come back loosely typed, and this
      // codebase leans on `any` at those boundaries throughout — downgraded to a
      // warning rather than failing CI on ~30 pre-existing, consistent instances.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  }
);
