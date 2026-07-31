import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './errors.ts';
import { enterSession, leaveSession } from './session.ts';

const DEMO_USER = {
  id: 'usr_maya',
  name: 'Maya Santos',
  email: 'maya@example.com',
  avatarUrl: 'https://example.com/maya.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('session', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('enterSession', () => {
    it('POSTs to /session with no body at all', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(JSON.stringify(DEMO_USER)),
      });

      await enterSession();

      // The absent body is the assertion. An endpoint that grants identity must not accept
      // one, and the client must not offer one — a `{ userId }` here would be the whole
      // "no userId from request bodies" rule undone at the door it was written for.
      const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
      expect(url).toBe('/api/session');
      expect(init).toMatchObject({ method: 'POST', body: null });
    });

    it('returns the user the server became, parsed', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(JSON.stringify(DEMO_USER)),
      });

      await expect(enterSession()).resolves.toMatchObject({ id: 'usr_maya' });
    });

    it('throws a typed ApiError when the demo user is missing from the seed', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: new Headers(),
        text: vi
          .fn()
          .mockResolvedValue(
            JSON.stringify({ error: 'The demo user is missing.', code: 'not_found' }),
          ),
      });

      await expect(enterSession()).rejects.toBeInstanceOf(ApiError);
    });
  });

  describe('leaveSession', () => {
    it('DELETEs /session and tolerates the empty 204 body', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(''),
      });

      await expect(leaveSession()).resolves.toBeUndefined();
      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/session',
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });
});
