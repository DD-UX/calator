import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './errors.ts';
import { createReview, getReviews } from './reviews.ts';

describe('reviews', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getReviews', () => {
    it('should fetch reviews with default pagination', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            items: [],
            total: 0,
            page: 1,
            pageSize: 12,
          }),
        ),
      });

      await getReviews('stay-123');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/stay-123/reviews',
        expect.anything(),
      );
    });

    it('should fetch reviews with custom pagination', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            items: [],
            total: 50,
            page: 2,
            pageSize: 24,
          }),
        ),
      });

      await getReviews('stay-123', { page: 2, pageSize: 24 });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/stay-123/reviews?page=2&pageSize=24',
        expect.anything(),
      );
    });
  });

  describe('createReview', () => {
    it('should create a review that is published', async () => {
      const input = { rating: 5, body: 'Excellent stay! Highly recommend this place to everyone.' };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            outcome: 'published',
            review: {
              id: 'review-1',
              stayId: 'stay-123',
              authorId: 'user-1',
              rating: 5,
              body: 'Excellent stay! Highly recommend this place to everyone.',
              status: 'published',
              createdAt: '2026-08-01T12:00:00Z',
              author: {
                id: 'user-1',
                name: 'Maya Santos',
                avatarUrl: 'https://example.com/avatar.jpg',
              },
            },
          }),
        ),
      });

      const result = await createReview('stay-123', input);

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/stay-123/reviews',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(input),
        }),
      );
      expect(result.outcome).toBe('published');
      if (result.outcome === 'published') {
        expect(result.review.rating).toBe(5);
      }
    });

    it('should create a review that is held for moderation', async () => {
      const input = {
        rating: 1,
        body: 'This place was terrible and the host was awful.',
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 202,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            outcome: 'held',
            message: 'Your review is being reviewed and will be published shortly.',
          }),
        ),
      });

      const result = await createReview('stay-123', input);

      expect(result.outcome).toBe('held');
      if (result.outcome === 'held') {
        expect(result.message).toBeTruthy();
      }
    });

    it('should validate the input before calling fetch', async () => {
      globalThis.fetch = vi.fn();

      // Rating 6 is invalid (max is 5).
      await expect(
        createReview('stay-123', { rating: 6, body: 'Great place with amazing views!' }),
      ).rejects.toThrow(ApiError);

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('should validate that the body is at least 20 characters', async () => {
      globalThis.fetch = vi.fn();

      await expect(createReview('stay-123', { rating: 5, body: 'Too short' })).rejects.toThrow(
        ApiError,
      );

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });
});
