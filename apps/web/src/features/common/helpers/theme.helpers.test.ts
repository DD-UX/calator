import { beforeEach, describe, expect, it } from 'vitest';

import { THEME, THEME_COOKIE, THEME_COOKIE_MAX_AGE_SECONDS } from '../constants/theme.constants.ts';
import { isTheme, writeThemeCookie } from './theme.helpers.ts';

describe('isTheme', () => {
  it('accepts the themes the value map declares', () => {
    expect(isTheme(THEME.classic)).toBe(true);
    expect(isTheme(THEME.neon)).toBe(true);
  });

  /**
   * The cases that matter, because this guard stands between a user-writable cookie and
   * an HTML attribute. `undefined` is the no-cookie path; the rest are what a hand-edited
   * cookie can contain.
   */
  it.each([undefined, null, '', 'Classic', 'dark', '" onload="alert(1)', 0, {}])(
    'rejects %o',
    (value) => {
      expect(isTheme(value)).toBe(false);
    },
  );
});

describe('writeThemeCookie', () => {
  beforeEach(() => {
    document.cookie = `${THEME_COOKIE}=; path=/; max-age=0`;
  });

  it('stores the theme under the cookie the server reads', () => {
    writeThemeCookie(THEME.neon);

    expect(document.cookie).toContain(`${THEME_COOKIE}=${THEME.neon}`);
  });

  it('replaces the previous choice rather than appending a second entry', () => {
    writeThemeCookie(THEME.neon);
    writeThemeCookie(THEME.classic);

    const entries = document.cookie.split(';').filter((c) => c.trim().startsWith(THEME_COOKIE));

    expect(entries).toHaveLength(1);
    expect(entries[0]).toContain(THEME.classic);
  });

  /**
   * jsdom drops the attributes from `document.cookie` on read, so the only way to assert
   * the cookie is persistent rather than session-scoped is to check the string that gets
   * written. Without `max-age` the preference dies with the tab, which is the exact bug
   * this whole approach exists to avoid and is invisible in any other assertion here.
   */
  it('writes a persistent, path-wide, Lax cookie', () => {
    const written: string[] = [];

    Object.defineProperty(document, 'cookie', {
      configurable: true,
      set: (value: string) => written.push(value),
      get: () => written.join('; '),
    });

    writeThemeCookie(THEME.neon);

    expect(written[0]).toBe(
      `${THEME_COOKIE}=${THEME.neon}; path=/; max-age=${THEME_COOKIE_MAX_AGE_SECONDS}; samesite=lax`,
    );

    delete (document as unknown as Record<string, unknown>).cookie;
  });
});
