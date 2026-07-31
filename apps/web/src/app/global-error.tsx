'use client';

import { AlertTriangle } from 'lucide-react';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';

import './globals.css';

/**
 * The last boundary: what renders when the ROOT layout itself throws.
 *
 * Three things follow from that, and each explains a line below that would otherwise look
 * like a shortcut.
 *
 * 1. It renders its own `<html>` and `<body>`. Next replaces the root layout with this
 *    component, so nothing else is going to.
 *
 * 2. It imports `globals.css` directly. The stylesheet normally arrives via the root
 *    layout — the thing that just failed — so without this import the crash screen would
 *    be unstyled text on white.
 *
 * 3. `data-theme` is hardcoded to `classic`. Every `--cal-*` token is defined under a
 *    `[data-theme]` selector, so the attribute is not decorative here: without it there
 *    are no tokens at all. The real value lives in a cookie that only a server component
 *    can read, and there is no server component left in this tree. Classic is the honest
 *    fallback — a visitor in neon sees one screen in the wrong palette, on the one screen
 *    that is already telling them something went wrong.
 *
 * The brand mark is set in the browser's serif rather than in Fraunces. `next/font`
 * injects its variable through a className on the root layout's `<body>`, which is exactly
 * what is missing here, so `font-display` would resolve to an undefined custom property.
 * A stack of real serifs is better than a silent fallback to sans.
 */
export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en" data-theme="classic">
      <body>
        <FlexItem
          role="alert"
          direction="col"
          align="center"
          justify="center"
          gap="sm"
          className="bg-surface-page min-h-dvh px-6 text-center"
        >
          <h1 lang="ro" className="text-ink font-serif text-3xl">
            Călător
          </h1>

          <AlertTriangle
            className="text-danger mt-6 mb-1 size-8"
            strokeWidth={1.5}
            aria-hidden="true"
          />

          <h2 className="text-ink text-lg font-semibold">The app could not start</h2>

          <p className="text-ink-muted max-w-prose text-sm">
            Something failed before any screen could load. Reloading usually clears it.
          </p>

          {/*
           * `reset()` re-mounts the whole tree from the root, which is the only recovery
           * available at this level — there is no parent segment left to retry into.
           */}
          <Button variant="secondary" onClick={reset} className="mt-3">
            Reload the app
          </Button>

          {error.digest ? (
            <p className="text-ink-subtle mt-2 font-mono text-xs">Reference: {error.digest}</p>
          ) : null}
        </FlexItem>
      </body>
    </html>
  );
}
