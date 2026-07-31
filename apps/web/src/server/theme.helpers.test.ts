import { beforeEach, describe, expect, it, vi } from 'vitest';

import { THEME, THEME_COOKIE, THEME_DEFAULT } from '~/features/common/constants/theme.constants.ts';

/**
 * `cookies()` reads from Next's request-scoped async storage, which does not exist
 * outside a request. Mocking the module is the only way to exercise this helper at all —
 * the same approach `identity.helpers.test.ts` takes for the same reason.
 */
const cookieStore = { get: vi.fn() };

vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve(cookieStore),
}));

const { getCurrentTheme } = await import('./theme.helpers.ts');

describe('getCurrentTheme', () => {
  beforeEach(() => {
    cookieStore.get.mockReset();
  });

  it('returns the stored theme when the cookie holds a known one', async () => {
    cookieStore.get.mockReturnValue({ name: THEME_COOKIE, value: THEME.neon });

    await expect(getCurrentTheme()).resolves.toBe(THEME.neon);
  });

  it('falls back to the default for a first-time visitor with no cookie', async () => {
    cookieStore.get.mockReturnValue(undefined);

    await expect(getCurrentTheme()).resolves.toBe(THEME_DEFAULT);
  });

  /**
   * The cookie is user-writable and its value is interpolated into `data-theme="…"` on
   * `<html>`. This asserts the value is validated rather than passed through — the one
   * behaviour here that is a security property and not a convenience.
   */
  it('falls back to the default rather than trusting an unknown value', async () => {
    cookieStore.get.mockReturnValue({ name: THEME_COOKIE, value: '" onload="alert(1)' });

    await expect(getCurrentTheme()).resolves.toBe(THEME_DEFAULT);
  });

  it('reads the same cookie name the client writes', async () => {
    cookieStore.get.mockReturnValue(undefined);

    await getCurrentTheme();

    expect(cookieStore.get).toHaveBeenCalledWith(THEME_COOKIE);
  });
});
