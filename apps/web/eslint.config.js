import { nextConfig } from '@calator/config/eslint/next';

export default [
  ...nextConfig,
  {
    // `public/storybook/**` is the design system's build, copied in by
    // `scripts/embed-storybook.mjs`. Without this line ESLint walks 9.7MB of minified,
    // fingerprinted vendor chunks and reports forty-two thousand problems in code nobody
    // in this repo wrote — which is not a lint failure, it is a lint outage.
    ignores: ['.next/**', 'next-env.d.ts', 'public/storybook/**'],
  },
];
