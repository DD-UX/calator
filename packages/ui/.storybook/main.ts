import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  // Storybook 9 folded controls/actions/viewport/docs into core, so `addon-essentials`
  // is gone rather than omitted. a11y stays an addon: it is the panel version of what
  // `pnpm test:a11y` enforces headlessly, and having both means a violation is visible
  // while authoring, not only in CI.
  addons: ['@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
};

export default config;
