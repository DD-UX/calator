import { describe, expect, it } from 'vitest';

import { GuestReviewSchema, GuestReviewWithStaySchema } from './guest-review.ts';

describe('GuestReviewSchema', () => {
  it('accepts a valid guest review', () => {
    const result = GuestReviewSchema.safeParse({
      id: 'grev_test_1',
      stayId: 'stay_cabin_123',
      userId: 'usr_maya',
      rating: 5,
      body: 'Left the cabin spotless, great communication',
      createdAt: '2026-01-15T00:00:00.000Z',
    });

    expect(result.success).toBe(true);
  });

  it('rejects a rating of 4.5', () => {
    const result = GuestReviewSchema.safeParse({
      id: 'grev_test_1',
      stayId: 'stay_cabin_123',
      userId: 'usr_maya',
      rating: 4.5,
      body: 'Guest was okay',
      createdAt: '2026-01-15T00:00:00.000Z',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('rating'))).toBe(true);
    }
  });

  it('rejects a rating of 0', () => {
    const result = GuestReviewSchema.safeParse({
      id: 'grev_test_1',
      stayId: 'stay_cabin_123',
      userId: 'usr_maya',
      rating: 0,
      body: 'Guest was okay',
      createdAt: '2026-01-15T00:00:00.000Z',
    });

    expect(result.success).toBe(false);
  });

  it('rejects a rating of 6', () => {
    const result = GuestReviewSchema.safeParse({
      id: 'grev_test_1',
      stayId: 'stay_cabin_123',
      userId: 'usr_maya',
      rating: 6,
      body: 'Guest was okay',
      createdAt: '2026-01-15T00:00:00.000Z',
    });

    expect(result.success).toBe(false);
  });
});

describe('GuestReviewWithStaySchema', () => {
  it('accepts a guest review with a joined stay reference', () => {
    const result = GuestReviewWithStaySchema.safeParse({
      id: 'grev_test_1',
      stayId: 'stay_cabin_123',
      userId: 'usr_maya',
      rating: 5,
      body: 'Excellent guest, would host again',
      createdAt: '2026-01-15T00:00:00.000Z',
      stay: {
        id: 'stay_cabin_123',
        slug: 'cabin-in-woods',
        name: 'Cozy Cabin',
        type: 'cabin',
        city: 'Wilderness',
        country: 'Canada',
        images: ['https://picsum.photos/seed/cabin/800/600'],
      },
    });

    expect(result.success).toBe(true);
  });
});
