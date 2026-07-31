import next from '@next/eslint-plugin-next';

import { reactConfig } from './react.js';

/**
 * Next.js layer. Next 16 removed `next lint`, so the plugin is wired by hand and
 * ESLint runs directly via `pnpm lint`.
 *
 * @type {import('eslint').Linter.Config[]}
 */
export const nextConfig = [
  ...reactConfig,

  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    plugins: { '@next/next': next },
    rules: {
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,
    },
  },

  {
    /**
     * The CSR boundary, enforced: only route handlers may touch the database.
     * A page or client component importing `@calator/db` is the one architectural
     * mistake that would quietly undo the whole "watch the frontend consume its
     * API" premise, so it fails the build rather than review.
     */
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/app/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@calator/db', '@calator/db/*'],
              message:
                'Only route handlers (src/app/api/**) may import @calator/db. Pages and components fetch through @calator/sdk over HTTP — see AGENTS.md, "apps/web — CSR by design".',
            },
          ],
        },
      ],
    },
  },

  {
    /* Next's file conventions are default-export only. */
    files: [
      'src/app/**/{page,layout,template,loading,error,not-found,global-error,default}.tsx',
      'src/app/**/{route,sitemap,robots,manifest,opengraph-image,icon,apple-icon}.{ts,tsx}',
      'next.config.{ts,mjs,js}',
    ],
    rules: { 'no-restricted-exports': 'off' },
  },
];

export default nextConfig;
