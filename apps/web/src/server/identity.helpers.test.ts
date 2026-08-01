import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieStore = { get: vi.fn() };
const findFirst = vi.fn();

vi.mock('next/headers', () => ({
  cookies: async () => cookieStore,
}));

vi.mock('~/server/db.helpers.ts', () => ({
  getDbWithForeignKeys: async () => ({ query: { users: { findFirst } } }),
}));

const { DEMO_USER_ID, getCurrentUserId, hasSession, requireSessionUserId } =
  await import('./identity.helpers.ts');

/** No cookie at all — the visitor has never been through the welcome gate. */
function noCookie() {
  cookieStore.get.mockReturnValue(undefined);
}

/**
 * A cookie the browser kept from an older world: it names a user who is not in the table.
 * This is the state that produced a 500 on a favorite toggle and a header that greeted
 * nobody, and it is the reason every one of these helpers does a lookup instead of
 * trusting the string.
 */
function staleCookie() {
  cookieStore.get.mockReturnValue({ value: 'user-maya' });
  findFirst.mockResolvedValue(undefined);
}

function validCookie() {
  cookieStore.get.mockReturnValue({ value: 'usr_maya' });
  findFirst.mockResolvedValue({ id: 'usr_maya' });
}

describe('identity helpers', () => {
  beforeEach(() => {
    cookieStore.get.mockReset();
    findFirst.mockReset();
  });

  it('DEMO_USER_ID matches the seed fixture', () => {
    // The seed defines 'usr_maya' as the demo user. This test fails if the constant here
    // and the seed ever diverge.
    expect(DEMO_USER_ID).toBe('usr_maya');
  });

  describe('getCurrentUserId — reads always get an identity', () => {
    it('falls back to the demo user with no cookie', async () => {
      noCookie();

      await expect(getCurrentUserId()).resolves.toBe(DEMO_USER_ID);
    });

    it('falls back to the demo user when the cookie names nobody', async () => {
      staleCookie();

      // NOT the cookie's value. Handing 'user-maya' onward is precisely what violated the
      // `userId FK → users` constraint and surfaced as an opaque 500.
      await expect(getCurrentUserId()).resolves.toBe(DEMO_USER_ID);
    });

    it('returns the session user when the cookie names a real one', async () => {
      validCookie();

      await expect(getCurrentUserId()).resolves.toBe('usr_maya');
    });
  });

  describe('requireSessionUserId — mutations get null instead of a fallback', () => {
    it('is null with no cookie', async () => {
      noCookie();

      await expect(requireSessionUserId()).resolves.toBeNull();
    });

    it('is null for a stale cookie', async () => {
      staleCookie();

      await expect(requireSessionUserId()).resolves.toBeNull();
    });

    it('is the user id for a valid cookie', async () => {
      validCookie();

      await expect(requireSessionUserId()).resolves.toBe('usr_maya');
    });
  });

  describe('hasSession — the gate agrees with the mutations', () => {
    it('is false with no cookie', async () => {
      noCookie();

      await expect(hasSession()).resolves.toBe(false);
    });

    it('is false for a stale cookie', async () => {
      staleCookie();

      // THE REGRESSION. This checked cookie PRESENCE and returned true here, letting a
      // stale cookie past the gate into an app whose every mutation answered 401 — a
      // session that looked real from the outside and did not exist to the server.
      await expect(hasSession()).resolves.toBe(false);
    });

    it('is true for a valid cookie', async () => {
      validCookie();

      await expect(hasSession()).resolves.toBe(true);
    });
  });

  it('never asks the database when there is no cookie to check', async () => {
    noCookie();

    await Promise.all([getCurrentUserId(), requireSessionUserId(), hasSession()]);

    expect(findFirst).not.toHaveBeenCalled();
  });
});
