'use client';

import { useEffect } from 'react';

/**
 * Publishes the page's own origin to CSS as `--print-origin`, so the print stylesheet can
 * print a link's destination as an ABSOLUTE url.
 *
 * A printed ticket is paper. `(/stays/alfama-tile-house)` on paper is a path with no host,
 * which is a dead end for the person holding it — the whole reason the brief asks for the
 * destination to be printed at all is that the paper should still lead somewhere.
 *
 * CSS can name `attr(href)` but has no way to ask what host it is running on, so the origin
 * must be HANDED to it. Handed, and not hardcoded: this app is served from localhost in
 * development, from a fresh preview domain on every branch, and from production. A literal
 * baked into the stylesheet prints the wrong host on two of those three, confidently and
 * with no way for a reader to tell.
 *
 * It goes on the document element rather than on the ticket for two reasons: custom
 * properties inherit, so a `::after` anywhere below can read it; and the ticket's `Card`
 * deliberately refuses a `style` prop, which is the kit's defence against hardcoded values
 * and not a rule worth bending for this.
 */
export function usePrintOrigin() {
  useEffect(() => {
    // `JSON.stringify` for the quotes, not for the JSON: `content` concatenates CSS
    // STRINGS, so an unquoted value would make the whole declaration invalid and the
    // destination would silently vanish from the page.
    document.documentElement.style.setProperty(
      '--print-origin',
      JSON.stringify(window.location.origin),
    );

    // Braces, not a concise body: `removeProperty` returns the old value, and a cleanup
    // function is typed to return nothing or another cleanup.
    return () => {
      document.documentElement.style.removeProperty('--print-origin');
    };
  }, []);
}
