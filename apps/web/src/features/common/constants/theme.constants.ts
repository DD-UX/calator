/**
 * Theme identity and where the preference is stored.
 *
 * The value map comes first and the type is derived from it, per the repo's
 * values-first rule — a hand-written `'classic' | 'neon'` union would be a second
 * source of truth that drifts the moment a third theme is added.
 */
export const THEME = {
  classic: 'classic',
  neon: 'neon',
} as const;

export type ThemeType = (typeof THEME)[keyof typeof THEME];

export const THEME_DEFAULT: ThemeType = THEME.classic;

/**
 * The preference lives in a COOKIE, not in `localStorage`, and that is the whole trick.
 *
 * Storage is client-only, so a server that cannot read the preference must guess, paint
 * the guess, and be corrected afterwards — which is a full-screen flash of the wrong
 * palette on every navigation for anyone who chose the other theme. The usual patch is a
 * blocking inline `<script>` in `<head>` that reads storage before first paint, which
 * means `dangerouslySetInnerHTML`, a `suppressHydrationWarning` to legalise the
 * attribute it mutates, and a theme that silently stops working without JavaScript.
 *
 * A cookie is sent with the document request, so the server renders
 * `<html data-theme="neon">` correctly the first time. No script, no flash to prevent,
 * nothing to suppress. This app already resolves identity from `calator_user` the same
 * way (`src/server/identity.helpers.ts`), so this is the existing pattern, not a new one.
 *
 * Underscore, not a colon, because a cookie name is an RFC 6265 token and `:` is a
 * separator — `calator:theme` is not a legal cookie name.
 */
export const THEME_COOKIE = 'calator_theme';

/** A year. The preference is a nicety; there is nothing to protect by expiring it sooner. */
export const THEME_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Where the value lives at runtime: `<html data-theme="…">`, which every token reads from. */
export const THEME_ATTRIBUTE = 'data-theme';
