import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './errors.ts';
import { getMyGuestReviews, getMyReviews, getReviewableStays } from './me.ts';

/** A fetch that answers every call with this body and a 200. */
function respondWith(body: unknown): void {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers(),
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  });
}

const STAY = {
  id: 'stay_metelkova-art-hotel',
  slug: 'metelkova-art-hotel',
  name: 'Metelkova Art Hotel',
  type: 'hotel',
  city: 'Ljubljana',
  country: 'Slovenia',
  images: ['https://picsum.photos/seed/x/1200/800'],
};

describe('the current user’s review world', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyReviews', () => {
    it('calls the endpoint and returns the parsed items', async () => {
      respondWith({
        items: [
          {
            id: 'rev_1',
            stayId: STAY.id,
            authorId: 'usr_maya',
            rating: 5,
            body: 'A genuinely lovely place with a warm host and a very quiet street.',
            status: 'published',
            createdAt: '2026-06-01T12:00:00Z',
            stay: STAY,
          },
        ],
      });

      const result = await getMyReviews();

      expect(globalThis.fetch).toHaveBeenCalledWith('/api/users/me/reviews', expect.anything());
      expect(result.items[0]?.stay.name).toBe('Metelkova Art Hotel');
    });

    it('keeps a flagged review rather than filtering it out', async () => {
      // The author is the one person entitled to know it exists and is waiting. If the
      // SDK dropped it, "why did my review vanish" would have no answer anywhere.
      respondWith({
        items: [
          {
            id: 'rev_2',
            stayId: STAY.id,
            authorId: 'usr_maya',
            rating: 1,
            body: 'A review that tripped the moderation filter on its way in, evidently.',
            status: 'flagged',
            createdAt: '2026-06-02T12:00:00Z',
            stay: STAY,
          },
        ],
      });

      const result = await getMyReviews();

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.status).toBe('flagged');
    });

    it('throws rather than returning a body that breaks the contract', async () => {
      // The whole reason the SDK sits in front of fetch: a rating of 9 is not a rating,
      // and the failure belongs here, not in a star component rendering nine stars.
      respondWith({
        items: [
          {
            id: 'rev_3',
            stayId: STAY.id,
            authorId: 'usr_maya',
            rating: 9,
            body: 'The rating on this one is impossible, which is the point of the test.',
            status: 'published',
            createdAt: '2026-06-03T12:00:00Z',
            stay: STAY,
          },
        ],
      });

      await expect(getMyReviews()).rejects.toThrow(ApiError);
    });
  });

  describe('getMyGuestReviews', () => {
    it('calls the endpoint and returns the parsed items', async () => {
      respondWith({
        items: [
          {
            id: 'grev_1',
            userId: 'usr_maya',
            stayId: STAY.id,
            rating: 5,
            body: 'A considerate guest who left the apartment exactly as she found it.',
            createdAt: '2026-03-10T12:00:00Z',
            stay: STAY,
          },
        ],
      });

      const result = await getMyGuestReviews();

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/users/me/guest-reviews',
        expect.anything(),
      );
      expect(result.items[0]?.userId).toBe('usr_maya');
    });
  });

  describe('getReviewableStays', () => {
    it('calls the endpoint and returns the parsed items', async () => {
      respondWith({
        items: [{ bookingId: 'bkg_1', checkIn: '2026-03-05', checkOut: '2026-03-09', stay: STAY }],
      });

      const result = await getReviewableStays();

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/users/me/reviewable-stays',
        expect.anything(),
      );
      expect(result.items[0]?.bookingId).toBe('bkg_1');
    });

    it('accepts an empty feed as a legitimate answer', async () => {
      // Nothing to review is the resting state of most accounts, not an error.
      respondWith({ items: [] });

      await expect(getReviewableStays()).resolves.toEqual({ items: [] });
    });
  });
});
