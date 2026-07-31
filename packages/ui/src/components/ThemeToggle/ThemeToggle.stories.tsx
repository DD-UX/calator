import type { Meta, StoryObj } from '@storybook/react-vite';
import type { PropsWithChildren } from 'react';
import { useState } from 'react';

import type { ThemeToggleProps } from './ThemeToggle.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';

const meta: Meta<typeof ThemeToggle> = {
  component: ThemeToggle,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof ThemeToggle>;

/**
 * `ThemeToggle` is controlled and holds no state of its own, so every story
 * needs a `useState` somewhere. That somewhere has to be a real component:
 * Storybook's `render` is a plain function the runtime calls, not a component it
 * mounts, so a hook written directly inside one is a rules-of-hooks violation —
 * and the version React will actually punish is not the lint error but the story
 * that silently keeps another story's state.
 *
 * One demo component instead of six inline copies also means the harness stays
 * one thing: each story below now differs only by what it is DEMONSTRATING.
 */
interface ThemeToggleDemoProps extends PropsWithChildren {
  initialTheme?: ThemeToggleProps['theme'];
}

function ThemeToggleDemo({ initialTheme = 'classic', children }: ThemeToggleDemoProps) {
  const [theme, setTheme] = useState(initialTheme);

  return (
    <div className="flex flex-col gap-4">
      <ThemeToggle theme={theme} onThemeChange={setTheme} />
      <div className="flex flex-col gap-2">
        <p className="text-ink text-sm font-medium">Current theme: {theme}</p>
        {children}
      </div>
    </div>
  );
}

export const Classic: Story = {
  render: () => <ThemeToggleDemo />,
};

export const Neon: Story = {
  render: () => <ThemeToggleDemo initialTheme="neon" />,
};

export const Interactive: Story = {
  render: () => (
    <ThemeToggleDemo>
      <p className="text-ink-muted text-sm">
        Click the toggle to switch between classic and neon themes. The icons crossfade with a
        subtle rotation.
      </p>
    </ThemeToggleDemo>
  ),
};

export const FocusVisible: Story = {
  render: () => (
    <ThemeToggleDemo>
      <p className="text-ink-muted text-sm">
        Tab to this button to see the focus ring. The aria-label describes the action that will
        happen.
      </p>
    </ThemeToggleDemo>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Tab to focus the toggle. The aria-label says “Switch to neon theme” (or classic), describing the action rather than the current state.',
      },
    },
  },
};

export const ReducedMotion: Story = {
  render: () => (
    <ThemeToggleDemo>
      <p className="text-ink-muted text-sm">
        Under prefers-reduced-motion, the icons swap instantly without the crossfade and rotation.
      </p>
    </ThemeToggleDemo>
  ),
};

function ThemeToggleInHeader() {
  const [theme, setTheme] = useState<ThemeToggleProps['theme']>('classic');

  return (
    <header className="border-border bg-surface flex items-center justify-between border-b px-6 py-4">
      {/* The brand is the one `<h1>` on a page, per AGENTS.md, and it is the reason
          the type has to carry Latin Extended-A: the ă is not decoration. */}
      <h1 lang="ro" className="text-ink text-xl font-bold">
        Călător
      </h1>
      <ThemeToggle theme={theme} onThemeChange={setTheme} />
    </header>
  );
}

export const InHeader: Story = {
  render: () => <ThemeToggleInHeader />,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        story: 'Theme toggle positioned in a header, the typical placement in the app.',
      },
    },
  },
};
