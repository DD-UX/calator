import type { Preview, StoryContext, StoryFn } from '@storybook/react-vite';
import { useLayoutEffect } from 'react';

import '../src/theme.css';

/**
 * The theme is written onto `document.documentElement`, which is where the app puts it
 * too — the no-flash script has to set the attribute before React exists, and an inline
 * script can only reach `<html>`.
 *
 * This used to wrap the story in a `[data-theme]` div instead, and that difference was
 * not cosmetic: every Radix portal (Dialog, Sheet, Select) escapes to `document.body`,
 * which sat OUTSIDE that wrapper. Custom properties inherit down the DOM, not the React
 * tree, so `bg-surface` inside a portal resolved to nothing, every overlay rendered
 * transparent with black fallback text, and the a11y sweep reported it honestly as a
 * pile of contrast failures. Theming the root is what makes a portal inherit tokens by
 * simply being in the document — which is also why no component needs to resolve a
 * portal container for itself.
 *
 * The theme comes from globals rather than from an arg so the sweep can drive it over
 * the URL (`?globals=theme:neon`) instead of needing a duplicate story per theme.
 */
function ThemeDecorator(Story: StoryFn, context: StoryContext) {
  const theme = context.globals['theme'] === 'neon' ? 'neon' : 'classic';

  // Layout, not passive: the attribute has to be on `<html>` before the browser paints,
  // or every story flashes the previous theme's palette on switch.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return <div className="bg-surface-page text-ink min-h-screen p-6">{Story()}</div>;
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
