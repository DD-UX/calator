import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Repo-wide ESLint baseline: correctness rules plus the parts of AGENTS.md that a
 * linter can enforce better than a reviewer can remember.
 *
 * @type {import('eslint').Linter.Config[]}
 */
export const baseConfig = [
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/*.gen.ts',
      '**/drizzle/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node, ...globals.es2023 },
    },
    rules: {
      /* --- TypeScript doctrine: no `any`, no cast-fighting --- */
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'error',

      /* --- Observability: "no stray console.log" is a rule, not a hope --- */
      'no-console': ['error', { allow: ['warn', 'error'] }],

      /* --- General hygiene --- */
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-implicit-coercion': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
    },
  },

  {
    /* Config files and scripts are tooling, not product code. */
    files: ['**/*.config.{js,mjs,ts}', '**/scripts/**', '**/*.setup.{js,mjs,ts}'],
    rules: { 'no-console': 'off' },
  },
];

export default baseConfig;
