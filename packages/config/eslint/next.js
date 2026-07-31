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
     * The CSR boundary, enforced: only server code may touch the database.
     * A page or client component importing `@calator/db` is the one architectural
     * mistake that would quietly undo the whole "watch the frontend consume its
     * API" premise, so it fails the build rather than review.
     *
     * Two directories are exempt, and the exemption is the definition of "server
     * code" in this app: `src/app/api/**` (the route handlers themselves) and
     * `src/server/**` (the helpers they share — the db connection with its FK
     * pragma, the request logger, the identity resolver). The alternative is a
     * per-file `rules: { 'no-restricted-imports': 'off' }` escape hatch in the
     * app's own config, which disables the WHOLE rule for that file and moves the
     * boundary out of the one place that documents it. `src/server` also states
     * the invariant in the path: nothing under it may ever reach the browser
     * bundle, which is exactly what a reviewer needs to check.
     */
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/app/api/**', 'src/server/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@calator/db', '@calator/db/*'],
              message:
                'Only route handlers (src/app/api/**) and server helpers (src/server/**) may import @calator/db. Pages and components fetch through @calator/sdk over HTTP — see AGENTS.md, "apps/web — CSR by design".',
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
