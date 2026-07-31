import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

import { baseConfig } from './base.js';

/**
 * React layer: the base rules plus component conventions and the a11y rules that
 * back the `pnpm test:a11y` promise at authoring time instead of at CI time.
 *
 * @type {import('eslint').Linter.Config[]}
 */
export const reactConfig = [
  ...baseConfig,

  {
    ...react.configs.flat.recommended,
    settings: { react: { version: 'detect' } },
  },
  react.configs.flat['jsx-runtime'],
  jsxA11y.flatConfigs.recommended,
  /* `configs.recommended` and `configs['recommended-latest']` are still the legacy
     eslintrc shape (plugins as a string array); only `configs.flat.*` is flat. */
  reactHooks.configs.flat.recommended,

  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      /**
       * AGENTS.md: "Named `function` declarations; no arrow components."
       * Encoded here so the convention is enforced rather than remembered.
       */
      'react/function-component-definition': [
        'error',
        { namedComponents: 'function-declaration', unnamedComponents: 'function-expression' },
      ],

      /* The React 19 compiler/runtime make these obsolete or wrong. */
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',

      /* Self-closing and fragment hygiene — small, but they keep diffs honest. */
      'react/self-closing-comp': 'error',
      'react/jsx-fragments': ['error', 'syntax'],
      'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
    },
  },
];

export default reactConfig;
