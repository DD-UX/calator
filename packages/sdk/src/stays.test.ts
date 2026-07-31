import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './errors.ts';
import { getAvailability, getStayDetail, getStays } from './stays.ts';

describe('stays', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStays', () => {
    it('should serialize a full query with all filters', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            items: [],
            total: 0,
            page: 2,
            pageSize: 24,
          }),
        ),
      });

      await getStays({
        q: 'beach',
        type: 'apartment',
        city: 'Barcelona',
        minPrice: 5000,
        maxPrice: 15000,
        guests: 4,
        checkIn: '2026-08-01',
        checkOut: '2026-08-05',
        sort: 'price_asc',
        page: 2,
        pageSize: 24,
      });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays?q=beach&type=apartment&city=Barcelona&minPrice=5000&maxPrice=15000&guests=4&checkIn=2026-08-01&checkOut=2026-08-05&sort=price_asc&page=2&pageSize=24',
        expect.anything(),
      );
    });

    it('should omit undefined values from the query string', async () => {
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

      await getStays({ city: 'Paris' });

      expect(globalThis.fetch).toHaveBeenCalledWith('/api/stays?city=Paris', expect.anything());
    });

    it('should omit defaults (page=1, pageSize=12, sort=relevance) to keep the URL clean', async () => {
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

      await getStays({ page: 1, pageSize: 12, sort: 'relevance' });

      // All defaults omitted; no query string at all.
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/stays', expect.anything());
    });

    it('should validate the query before calling fetch', async () => {
      globalThis.fetch = vi.fn();

      // checkOut before checkIn — invalid.
      await expect(getStays({ checkIn: '2026-08-05', checkOut: '2026-08-01' })).rejects.toThrow(
        ApiError,
      );

      // Fetch should NOT have been called.
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('should validate that minPrice <= maxPrice', async () => {
      globalThis.fetch = vi.fn();

      await expect(getStays({ minPrice: 10000, maxPrice: 5000 })).rejects.toThrow(ApiError);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });

  describe('getStayDetail', () => {
    it('should fetch a stay by ID', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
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
            summary: null,
          }),
        ),
      });

      const result = await getStayDetail('stay-123');

      expect(globalThis.fetch).toHaveBeenCalledWith('/api/stays/stay-123', expect.anything());
      expect(result.id).toBe('stay-123');
    });

    it('should fetch a stay by slug', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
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
            summary: null,
          }),
        ),
      });

      const result = await getStayDetail('barcelona-beach-apartment');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/barcelona-beach-apartment',
        expect.anything(),
      );
      expect(result.slug).toBe('barcelona-beach-apartment');
    });
  });

  describe('getAvailability', () => {
    it('should fetch availability with a date range', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            stayId: 'stay-123',
            blocked: [
              { start: '2026-08-01', end: '2026-08-05' },
              { start: '2026-08-10', end: '2026-08-15' },
            ],
          }),
        ),
      });

      const result = await getAvailability('stay-123', {
        from: '2026-08-01',
        to: '2026-08-31',
      });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/stay-123/availability?from=2026-08-01&to=2026-08-31',
        expect.anything(),
      );
      expect(result.blocked).toHaveLength(2);
    });

    it('should fetch availability without a query', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            stayId: 'stay-123',
            blocked: [],
          }),
        ),
      });

      await getAvailability('stay-123');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/stays/stay-123/availability',
        expect.anything(),
      );
    });
  });
});
