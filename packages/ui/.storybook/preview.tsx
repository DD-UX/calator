import type { DecoratorFunction } from '@storybook/csf';
import type { Preview, ReactRenderer } from '@storybook/react';
import { useEffect } from 'react';

import '../src/theme.css';

/**
 * Theme decorator — wraps every story in a [data-theme] container and re-renders
 * when the global theme toolbar changes.
 *
 * The decorator reads the theme from the story's global context and applies it to
 * the preview root, so the token sheet's [data-theme] selectors resolve correctly.
 */
function ThemeDecorator(
  Story: ReactRenderer['storyFn'],
  context: Parameters<DecoratorFunction<ReactRenderer>>[1],
) {
  const theme = context.globals.theme || 'classic';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return <Story />;
}

const preview: Preview = {
  decorators: [ThemeDecorator],
  globalTypes: {
    theme: {
      description: 'Theme toggle',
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
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
