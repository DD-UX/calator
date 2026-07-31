import type { ThemeType } from '../constants/theme.constants.ts';
import { THEME, THEME_COOKIE, THEME_COOKIE_MAX_AGE_SECONDS } from '../constants/theme.constants.ts';

/**
 * Narrows an unknown string to a theme.
 *
 * Used on both sides of the wire, because a cookie is user-writable and its value lands
 * in `data-theme="…"`, which is a CSS attribute selector. Nothing about the current
 * stylesheet makes an arbitrary value exploitable; the check costs one comparison and
 * removes the question permanently.
 */
export function isTheme(value: unknown): value is ThemeType {
  return value === THEME.classic || value === THEME.neon;
}

/**
 * Persist the choice for future document requests.
 *
 * Written from the client rather than through a server action because nothing on the
 * server needs to react to it: the attribute is already flipped by the time this runs,
 * and the cookie exists purely so the NEXT document request renders the right palette.
 * A round trip would buy nothing and make the toggle await the network.
 *
 * `SameSite=Lax` because this is a display preference that should survive following a
 * shared link, and there is nothing here worth a CSRF story. No `Secure` flag: it would
 * make the toggle silently forget itself on `http://localhost`.
 */
export function writeThemeCookie(theme: ThemeType): void {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}
