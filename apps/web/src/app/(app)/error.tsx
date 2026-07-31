'use client';

import { FlexItem } from '@calator/ui/components/FlexItem';

import { StateError } from '~/features/common/components/StateError.tsx';

/**
 * The error boundary for every screen inside the app chrome.
 *
 * `'use client'` is not a choice here — an error boundary has to hold state and hand back
 * a `reset` callback, so Next requires it. What that buys is `reset()`: React re-renders
 * the segment in place, so a failed screen retries WITHOUT a full page load, keeping the
 * header, the theme and the scroll position.
 *
 * The UI is `StateError` because that is what every in-page failure in this app already
 * looks like — a route-level crash should not introduce a second visual language for the
 * same event. `messageForError` reads the SDK's typed `ApiError` when the throw came from
 * one and falls back to a plain sentence otherwise, so a 404 thrown deep in a component
 * still says "we could not find that".
 *
 * There is no `console.error` effect. Next already logs the thrown error server-side and
 * prints it in the browser console in development, so adding one would double the noise
 * and buy nothing — and an effect whose only job is logging is the kind of `useEffect`
 * AGENTS.md exists to keep out.
 */
export interface AppErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppError({ error, reset }: AppErrorProps) {
  return (
    <FlexItem direction="col" align="center" gap="none">
      <StateError error={error} onRetry={reset} title="This page hit a problem" className="pb-4" />

      {/*
       * The digest is the ONLY handle on a production error: server stacks are stripped
       * before they reach the browser, and this hash is what ties what the visitor saw to
       * a line in the server log. It is absent in development, where the real stack is
       * already on screen, so this renders nothing rather than an empty label.
       */}
      {error.digest ? (
        <p className="text-ink-subtle pb-16 font-mono text-xs">Reference: {error.digest}</p>
      ) : null}
    </FlexItem>
  );
}
