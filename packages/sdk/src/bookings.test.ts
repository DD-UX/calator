import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createBooking, getBooking } from './bookings.ts';
import { ApiError } from './errors.ts';

describe('bookings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createBooking', () => {
    it('should create a booking successfully', async () => {
      const input = {
        stayId: 'stay-123',
        checkIn: '2026-08-01',
        checkOut: '2026-08-05',
        guests: 2,
        guestName: 'Maya Santos',
        guestEmail: 'maya@example.com',
        payment: { mock: true as const },
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            id: 'booking-1',
            confirmationCode: 'CAL-7F3K9Q',
            userId: 'user-1',
            stayId: 'stay-123',
            checkIn: '2026-08-01',
            checkOut: '2026-08-05',
            guests: 2,
            guestName: 'Maya Santos',
            guestEmail: 'maya@example.com',
            subtotalCents: 34000,
            cleaningFeeCents: 2000,
            taxesCents: 3240,
            totalCents: 39240,
            status: 'confirmed',
            createdAt: '2026-07-31T12:00:00Z',
            stay: {
              id: 'stay-123',
              slug: 'barcelona-beach-apartment',
              name: 'Barcelona Beach Apartment',
              type: 'apartment',
              city: 'Barcelona',
              country: 'Spain',
              lat: 41.3851,
              lng: 2.1734,
              description: 'A lovely beachfront apartment.',
              amenities: ['wifi', 'kitchen'],
              images: ['https://example.com/img.jpg'],
              nightlyPriceCents: 8500,
              currency: 'EUR',
              cleaningFeeCents: 2000,
              maxGuests: 4,
              avgRating: 4.5,
              reviewCount: 42,
              createdAt: '2025-01-01T00:00:00Z',
            },
          }),
        ),
      });

      const result = await createBooking(input);

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/bookings',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(input),
        }),
      );
      expect(result.confirmationCode).toBe('CAL-7F3K9Q');
      expect(result.totalCents).toBe(39240);
    });

    it('should validate the input before calling fetch', async () => {
      globalThis.fetch = vi.fn();

      // checkOut before checkIn — invalid.
      await expect(
        createBooking({
          stayId: 'stay-123',
          checkIn: '2026-08-05',
          checkOut: '2026-08-01',
          guests: 2,
          guestName: 'Maya Santos',
          guestEmail: 'maya@example.com',
          payment: { mock: true as const },
        }),
      ).rejects.toThrow(ApiError);

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('should validate guest name length', async () => {
      globalThis.fetch = vi.fn();

      await expect(
        createBooking({
          stayId: 'stay-123',
          checkIn: '2026-08-01',
          checkOut: '2026-08-05',
          guests: 2,
          guestName: 'A',
          guestEmail: 'maya@example.com',
          payment: { mock: true as const },
        }),
      ).rejects.toThrow(ApiError);

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('should validate email format', async () => {
      globalThis.fetch = vi.fn();

      await expect(
        createBooking({
          stayId: 'stay-123',
          checkIn: '2026-08-01',
          checkOut: '2026-08-05',
          guests: 2,
          guestName: 'Maya Santos',
          guestEmail: 'not-an-email',
          payment: { mock: true as const },
        }),
      ).rejects.toThrow(ApiError);

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });

  describe('getBooking', () => {
    it('should fetch a booking by confirmation code', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            id: 'booking-1',
            confirmationCode: 'CAL-7F3K9Q',
            userId: 'user-1',
            stayId: 'stay-123',
            checkIn: '2026-08-01',
            checkOut: '2026-08-05',
            guests: 2,
            guestName: 'Maya Santos',
            guestEmail: 'maya@example.com',
            subtotalCents: 34000,
            cleaningFeeCents: 2000,
            taxesCents: 3240,
            totalCents: 39240,
            status: 'confirmed',
            createdAt: '2026-07-31T12:00:00Z',
            stay: {
              id: 'stay-123',
              slug: 'barcelona-beach-apartment',
              name: 'Barcelona Beach Apartment',
              type: 'apartment',
              city: 'Barcelona',
              country: 'Spain',
              lat: 41.3851,
              lng: 2.1734,
              description: 'A lovely beachfront apartment.',
              amenities: ['wifi', 'kitchen'],
              images: ['https://example.com/img.jpg'],
              nightlyPriceCents: 8500,
              currency: 'EUR',
              cleaningFeeCents: 2000,
              maxGuests: 4,
              avgRating: 4.5,
              reviewCount: 42,
              createdAt: '2025-01-01T00:00:00Z',
            },
          }),
        ),
      });

      const result = await getBooking('CAL-7F3K9Q');

      expect(globalThis.fetch).toHaveBeenCalledWith('/api/bookings/CAL-7F3K9Q', expect.anything());
      expect(result.confirmationCode).toBe('CAL-7F3K9Q');
    });
  });
});
