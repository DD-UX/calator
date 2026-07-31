import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  // Storybook 9 folded controls/actions/viewport/docs into core, so `addon-essentials`
  // is gone rather than omitted. a11y stays an addon: it is the panel version of what
  // `pnpm test:a11y` enforces headlessly, so a violation can be inspected while authoring
  // instead of only being reported by CI.
  //
  // Its automatic on-render check is switched OFF in `preview.tsx` (`globals.a11y.manual`)
  // — it collided with the sweep's own axe run. The panel still analyses on demand, which
  // is the half that is useful while authoring; the enforcing half is `pnpm test:a11y`.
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
