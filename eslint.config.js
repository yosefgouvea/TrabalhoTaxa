// ESLint 9 flat config — replaces .eslintrc.cjs (legacy format not supported by ESLint 9 by default)
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
  // Global ignores
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/*.d.ts',
    ],
  },

  // TypeScript/TSX files across shared/, backend/, frontend/
  {
    files: ['shared/**/*.ts', 'backend/**/*.ts', 'frontend/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
      },
      globals: {
        // Node globals
        process: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        // Browser globals
        window: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        Response: 'readonly',
        RequestInit: 'readonly',
        // ES2022 globals
        Promise: 'readonly',
        Map: 'readonly',
        Set: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      // Core recommended rules (subset of eslint:recommended relevant for TS)
      'no-unused-vars': 'off', // Disabled in favour of @typescript-eslint version below
      'no-undef': 'off',       // TypeScript handles this

      // TypeScript rules
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          varsIgnorePattern: '^_',
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      // no-console allowed in Node entry points (index.ts already has eslint-disable inline)
      // no-require-imports: off for .cjs / commonjs interop patterns
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
];
