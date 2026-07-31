'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useRouter } from 'next/navigation';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { ImageWithFallback } from '@calator/ui/components/ImageWithFallback';
import { Skeleton } from '@calator/ui/components/Skeleton';
import { toast } from '@calator/ui/components/Toast';
import { useDelayedFlag } from '@calator/ui/hooks/useDelayedFlag';

import { AppThemeToggle } from '~/features/common/components/AppThemeToggle.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { useCurrentUser } from '~/features/common/context/CurrentUser.context.tsx';

/**
 * The welcome gate — entry point to Călător.
 *
 * Full-viewport centred column on page surface, no app chrome. The brand `<h1>` at the
 * centre, Maya's avatar with a gold ring, one CTA that calls `enter()` and navigates to
 * the search. Lives outside the `(app)` route group so it has no header.
 *
 * IDENTITY. The provider calls `getMe()`, which with no cookie answers with the demo
 * account — the person this screen is offering to continue as. That is not incidental:
 * the provider used to skip the fetch when the session cookie was absent, and the gate
 * consequently rendered no avatar and no name at all. `enter()` sets the session cookie
 * and, once it resolves, pushes to `/stays`. A client never writes `document.cookie`.
 *
 * LOADING STATES. While `isLoading` (the first-load fetch of Maya's name + avatar),
 * renders a structural-twin skeleton the exact size of the avatar + name block, so
 * nothing shifts when it lands. The CTA's pending state is disabled + spinner via
 * `useDelayedFlag` — mutations use the anti-flash gate, first-load skeletons do not.
 *
 * MOTION. One fade-up entrance for the whole column, and under `useReducedMotion` it
 * collapses to opacity-only.
 */
export function WelcomeMain() {
  const router = useRouter();
  const { user, isLoading, isPending, enter } = useCurrentUser();
  const reducedMotion = useReducedMotion();
  const showSpinner = useDelayedFlag(isPending);

  const handleEnter = async () => {
    try {
      const entered = await enter();
      if (entered) {
        router.push(ROUTES.stays);
      }
    } catch {
      toast.error('Could not enter the demo. Please try again.');
    }
  };

  return (
    <FlexItem
      direction="col"
      align="center"
      justify="center"
      gap="md"
      className="bg-surface-page relative min-h-dvh px-8 text-center"
    >
      <div className="absolute top-8 right-8">
        <AppThemeToggle />
      </div>

      {/*
       * 10px, not 20: the composition spec asks for a settle, not an arrival. At twice the
       * distance the column reads as sliding in from off-screen, which is a different and
       * louder gesture than the one the gate wants.
       */}
      <motion.div
        initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <FlexItem direction="col" align="center" gap="md">
          <p className="text-ink-muted text-sm tracking-wide uppercase">Your travel companion</p>

          <h1 lang="ro" className="font-display text-5xl">
            Călător
          </h1>

          <p className="text-ink-muted text-base">Demo bookings, real experience</p>

          {isLoading ? (
            <FlexItem direction="col" align="center" gap="sm" className="mt-4">
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="h-5 w-32" />
            </FlexItem>
          ) : user ? (
            <FlexItem direction="col" align="center" gap="sm" className="mt-4">
              <div className="ring-gold rounded-full ring-2">
                <ImageWithFallback
                  src={user.avatarUrl ?? ''}
                  alt=""
                  className="size-16 rounded-full object-cover"
                />
              </div>
              <p className="text-ink text-sm font-medium">{user.name}</p>
            </FlexItem>
          ) : null}

          <p className="text-ink-muted text-xs">Demo account · no sign-in required</p>

          <Button
            size="lg"
            loading={showSpinner}
            disabled={isPending || isLoading}
            onClick={() => void handleEnter()}
            className="mt-2"
          >
            Continue as {user?.name ?? 'Maya Santos'}
          </Button>
        </FlexItem>
      </motion.div>
    </FlexItem>
  );
}
