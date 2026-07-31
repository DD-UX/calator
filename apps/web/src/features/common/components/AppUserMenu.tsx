'use client';

import { Heart, LogOut, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { ImageWithFallback } from '@calator/ui/components/ImageWithFallback';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@calator/ui/components/Sheet';
import { Skeleton } from '@calator/ui/components/Skeleton';

import { ROUTES } from '../constants/routes.constants.ts';
import { useCurrentUser } from '../context/CurrentUser.context.tsx';

/**
 * The account menu, as a sheet rather than a dropdown.
 *
 * A dropdown would mean vendoring a whole Radix menu primitive to hold three rows. The
 * kit already ships `Sheet`, which is the same focus trap, the same escape handling and
 * the same `aria-modal` correctness — and on a 375px viewport it is the better shape
 * anyway, so this is one component instead of one-per-breakpoint.
 *
 * The trigger is the avatar. The avatar has a gold ring because gold informs and this is
 * informational (AGENTS.md colour grammar) — it is not an action colour, and the ring is
 * not doing the work of a button.
 */

export function AppUserMenu() {
  const { user, isLoading, leave, isPending } = useCurrentUser();
  const [open, setOpen] = useState(false);

  // A structural twin, not a spinner: the avatar's exact size, so the header does not
  // reflow the instant `GET /api/me` answers. Skeletons are the anti-shift tool.
  if (isLoading) return <Skeleton className="size-9 rounded-full" />;

  if (!user) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        // The name carries the person, not just "Account" — with one demo user that
        // reads as flavour, but it is what makes the control self-describing.
        aria-label={`Account menu for ${user.name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="ring-gold focus-visible:ring-ring rounded-full ring-2 ring-offset-2 focus-visible:ring-2 focus-visible:outline-none"
      >
        <ImageWithFallback
          src={user.avatarUrl ?? ''}
          alt=""
          className="size-9 rounded-full object-cover"
        />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>{user.name}</SheetTitle>
            {/*
              The simulation is framed honestly and never dressed up as auth — this is
              the sentence that does it, in the one place a user looks for their account.
            */}
            <SheetDescription>Demo account · no sign-in required</SheetDescription>
          </SheetHeader>

          <FlexItem direction="col" gap="xs" className="mt-6">
            <Link
              href={ROUTES.stays}
              onClick={() => setOpen(false)}
              className="text-ink hover:bg-surface-sunken focus-visible:ring-ring flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm focus-visible:ring-2 focus-visible:outline-none"
            >
              <Search className="size-4" aria-hidden="true" />
              Browse stays
            </Link>
            <Link
              href={ROUTES.favorites}
              onClick={() => setOpen(false)}
              className="text-ink hover:bg-surface-sunken focus-visible:ring-ring flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm focus-visible:ring-2 focus-visible:outline-none"
            >
              <Heart className="size-4" aria-hidden="true" />
              Favourites
            </Link>
          </FlexItem>

          <div className="border-border-subtle mt-6 border-t pt-6">
            <Button
              variant="secondary"
              loading={isPending}
              onClick={() => void leave()}
              className="w-full"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Leave the demo
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
