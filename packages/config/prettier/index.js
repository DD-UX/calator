/**
 * Prettier is the source of truth for layout across the repo — prose and config
 * included. Nobody hand-orders an import or a Tailwind class.
 */

/**
 * Plugins are resolved to absolute URLs from THIS file, not left as bare specifiers.
 *
 * Prettier resolves plugin strings from the working directory, but under pnpm's
 * strict `node_modules` the plugins are only visible to `@calator/config`, which
 * declares them. A bare string therefore works when you run Prettier inside
 * `packages/config` and fails everywhere else — including the repo root, which is
 * where `pnpm format` runs. Resolving here makes the config portable to any cwd.
 */
const pluginPath = (specifier) => import.meta.resolve(specifier);

/** @type {import('prettier').Config} */
const config = {
  printWidth: 100,
  singleQuote: true,
  semi: true,
  trailingComma: 'all',
  arrowParens: 'always',

  /**
   * Plugin ORDER IS LOAD-BEARING: prettier-plugin-tailwindcss must be last,
   * because it wraps the printer of whichever plugin precedes it. Put it
   * anywhere else and the import sorter silently stops running.
   */
  plugins: [
    pluginPath('@ianvs/prettier-plugin-sort-imports'),
    pluginPath('prettier-plugin-tailwindcss'),
  ],

  /**
   * Import groups: node builtins → external → workspace → app-internal → relative.
   * `<TYPES>` entries keep `import type` lines grouped alongside their values.
   *
   * `~/` is `apps/web`'s alias for its own `src/`. Without an explicit group it falls
   * into `<THIRD_PARTY_MODULES>` and sorts by character code — `~` is 126, above every
   * letter — so a file's own modules land ABOVE `next` and `react`. It reads as a
   * mistake, and it is one, just not the author's.
   */
  importOrder: [
    '<BUILTIN_MODULES>',
    '',
    '<TYPES>',
    '<THIRD_PARTY_MODULES>',
    '',
    '<TYPES>^@calator/',
    '^@calator/(.*)$',
    '',
    '<TYPES>^~/',
    '^~/(.*)$',
    '',
    '<TYPES>^[.]',
    '^[.]',
  ],
  importOrderParserPlugins: ['typescript', 'jsx', 'decorators-with-export'],
  importOrderTypeScriptVersion: '5.0.0',

  overrides: [
    {
      files: '*.md',
      options: { proseWrap: 'preserve' },
    },
  ],
};

export default config;
