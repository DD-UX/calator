import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import GlobalError from './global-error.tsx';

describe('global error boundary', () => {
  it('owns the document element, because the root layout is what failed', () => {
    render(<GlobalError error={new Error('boom')} reset={vi.fn()} />);

    // Next REPLACES the root layout with this component, so nothing else is going to emit
    // `<html>`/`<body>`. Omitting them produces a blank screen, not a crash screen.
    //
    // The assertion reaches for `document.documentElement` rather than the render
    // container on purpose: React 19 does not create a second `<html>` node when one is
    // rendered — it applies the props to the document's existing one and drops the
    // children in place. Querying the container for `html` finds nothing and looks like
    // the component forgot to render it.
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('pins a theme, because every token is defined under a [data-theme] selector', () => {
    render(<GlobalError error={new Error('boom')} reset={vi.fn()} />);

    // Not cosmetic. `theme.css` defines `--cal-*` only under `[data-theme='classic']` and
    // `[data-theme='neon']` — with the attribute missing there is no surface colour, no
    // ink colour, nothing. The cookie that holds the real preference is unreadable from a
    // client component, so classic is the deliberate fallback.
    expect(document.documentElement).toHaveAttribute('data-theme', 'classic');
  });

  it('offers the only recovery available at the root', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(<GlobalError error={new Error('boom')} reset={reset} />);
    await user.click(screen.getByRole('button', { name: /reload the app/i }));

    expect(reset).toHaveBeenCalledOnce();
  });

  it('says what happened, in a region that announces itself', () => {
    render(<GlobalError error={new Error('boom')} reset={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent('The app could not start');
  });

  it('keeps the brand mark out of the display font it cannot load', () => {
    render(<GlobalError error={new Error('boom')} reset={vi.fn()} />);

    // `next/font` injects `--cal-font-display` through a className on the root layout's
    // `<body>` — the very thing this screen replaces. `font-display` would resolve to an
    // undefined custom property and silently fall back to sans-serif, so the mark asks
    // for a real serif stack instead.
    const brand = screen.getByRole('heading', { level: 1, name: 'Călător' });

    expect(brand).toHaveClass('font-serif');
    expect(brand).not.toHaveClass('font-display');
  });
});
