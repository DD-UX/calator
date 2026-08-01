'use client';

import { Heart, LogOut, Star } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@calator/ui/components/Avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@calator/ui/components/DropdownMenu';
import { Skeleton } from '@calator/ui/components/Skeleton';

import { ROUTES } from '../constants/routes.constants.ts';
import { useCurrentUser } from '../context/CurrentUser.context.tsx';

/**
 * The account chip: who you are, and the three things an account can do.
 *
 * A MENU, NOT A SHEET. This was a sheet, on the reasoning that the kit already shipped
 * one and a 375px viewport prefers a panel. Both halves turned out to be wrong. The kit
 * ships `DropdownMenu` too, so nothing is saved; and a sheet is a MODAL — it dims the
 * page, traps focus and takes over the screen to offer two links and a log out. That is
 * the wrong weight for a menu, and it announces itself as `dialog` when what it is is a
 * `menu`. Radix's menu brings the roles, arrow-key ring, Esc, and focus return to the
 * trigger for free, at every viewport.
 *
 * THE ROWS THAT NAVIGATE ARE ANCHORS (`asChild` + `Link`), so they can be middle-clicked
 * and opened in a new tab, and are announced with their destination. Only Log out — which
 * performs something rather than going somewhere — is a plain item.
 *
 * THE NAME IS HIDDEN, NOT DROPPED, below `md`. It stays in the trigger's `aria-label` at
 * every width, so the control is self-describing even when it is 32px of photograph. The
 * visible name is contained in that label, which is what keeps voice control working.
 *
 * The avatar carries a gold ring because gold informs (AGENTS.md colour grammar) and this
 * is informational — it marks "this is you", it is not an action colour, and the ring is
 * not doing the work of a button.
 */

export function AppUserMenu() {
  const { user, isLoading, leave, isPending } = useCurrentUser();

  // A structural twin, not a spinner: the avatar's exact size, so the header does not
  // reflow the instant `GET /api/me` answers. Skeletons are the anti-shift tool.
  if (isLoading) return <Skeleton className="size-8 rounded-full" />;

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // The name carries the person, not just "Account" — and it is what the label
        // below `md` has instead of visible text.
        aria-label={`Account menu for ${user.name}`}
        className="focus-visible:ring-ring flex items-center gap-2 rounded-full focus-visible:ring-2 focus-visible:outline-none md:pr-2"
      >
        <Avatar src={user.avatarUrl ?? ''} alt="" name={user.name} size="sm" ring />
        <span className="text-ink hidden text-sm font-medium md:inline">{user.name}</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-56">
        {/*
          The simulation is framed honestly and never dressed up as auth — this is the
          sentence that does it, in the one place a user looks for their account.
        */}
        <DropdownMenuLabel className="font-normal">
          <span className="text-ink block text-sm font-medium">{user.name}</span>
          Demo account · no sign-in required
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href={ROUTES.reviews} className="gap-3">
            <Star className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            My Reviews
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={ROUTES.favorites} className="gap-3">
            <Heart className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            Favorites
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/*
          Disabled while the DELETE is in flight: a row that looks idle mid-request invites
          the second click, and the second click races the redirect.
        */}
        <DropdownMenuItem disabled={isPending} onSelect={() => void leave()} className="gap-3">
          <LogOut className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
