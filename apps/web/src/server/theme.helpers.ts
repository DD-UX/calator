import { cookies } from 'next/headers';

import type { ThemeType } from '~/features/common/constants/theme.constants.ts';
import { THEME_COOKIE, THEME_DEFAULT } from '~/features/common/constants/theme.constants.ts';
import { isTheme } from '~/features/common/helpers/theme.helpers.ts';

/**
 * Resolves the theme for THIS document request, so the root layout can render
 * `<html data-theme="…">` already correct.
 *
 * This is the entire anti-flash mechanism. The alternative — reading `localStorage` in a
 * blocking inline script — exists only because storage is invisible to the server; a
 * cookie is not, so the correction never has to happen and there is nothing to correct.
 *
 * Anything unrecognised resolves to the default rather than being trusted: the cookie is
 * user-writable and its value is interpolated into an HTML attribute.
 *
 * Next 16: `cookies()` is async, and awaiting it opts the layout into dynamic rendering.
 * That is not a cost here — a per-user preference cannot be baked into a static shell and
 * be correct, and every page in this app fetches its data client-side anyway, so there is
 * no static HTML worth preserving.
 */
export async function getCurrentTheme(): Promise<ThemeType> {
  const cookieStore = await cookies();
  const themeCookie = cookieStore.get(THEME_COOKIE);

  return isTheme(themeCookie?.value) ? themeCookie.value : THEME_DEFAULT;
}
