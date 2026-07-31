import { nextConfig } from '@calator/config/eslint/next';

export default [
  ...nextConfig,
  {
    ignores: ['.next/**', 'next-env.d.ts'],
  },
  {
    // db.helpers.ts is a server-only helper for route handlers to centralize the FK pragma.
    files: ['src/lib/db.helpers.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
];
