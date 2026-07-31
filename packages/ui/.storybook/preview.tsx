import type { Preview, StoryContext, StoryFn } from '@storybook/react-vite';

import '../src/theme.css';

/**
 * Themes are applied by wrapping the story in a `[data-theme]` element rather than by
 * writing the attribute onto `document.documentElement` in an effect. The token sheet's
 * selectors are attribute selectors, not `:root` selectors, so both work — but the
 * wrapper needs no hook, leaves no global state behind between stories, and lets the
 * a11y sweep scan exactly the subtree it is judging.
 *
 * The theme comes from globals rather than from an arg so the sweep can drive it over
 * the URL (`?globals=theme:neon`) instead of needing a duplicate story per theme.
 */
function ThemeDecorator(Story: StoryFn, context: StoryContext) {
  const theme = context.globals['theme'] === 'neon' ? 'neon' : 'classic';

  return (
    <div data-theme={theme} className="bg-surface-page text-ink min-h-screen p-6">
      <Story />
    </div>
  );
}

const preview: Preview = {
  decorators: [ThemeDecorator],
  initialGlobals: { theme: 'classic' },
  globalTypes: {
    theme: {
      description: 'Classic by day, neon by night',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'classic', title: 'Classic', icon: 'sun' },
          { value: 'neon', title: 'Neon', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
};

export default preview;
