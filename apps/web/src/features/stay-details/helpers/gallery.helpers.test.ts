import { describe, expect, it } from 'vitest';

import { neighbourImages, stepIndex } from './gallery.helpers.ts';

const IMAGES = ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'];

describe('gallery.helpers', () => {
  describe('stepIndex', () => {
    it('wraps forward off the end', () => {
      expect(stepIndex(3, 1, 4)).toBe(0);
    });

    it('wraps backward off the start', () => {
      // WHY: `-1 % 4` is `-1` in JavaScript, not `3` — the remainder keeps the sign of the
      // dividend. A carousel written with a bare `%` shows nothing when you step left from
      // the first frame.
      expect(stepIndex(0, -1, 4)).toBe(3);
    });

    it('stays put when there is nothing to step through', () => {
      expect(stepIndex(0, 1, 0)).toBe(0);
    });
  });

  describe('neighbourImages', () => {
    it('offers the picture either side of the current one', () => {
      expect(neighbourImages(IMAGES, 1)).toEqual(['c.jpg', 'a.jpg']);
    });

    it('wraps at the ends, because the carousel does', () => {
      expect(neighbourImages(IMAGES, 0)).toEqual(['b.jpg', 'd.jpg']);
      expect(neighbourImages(IMAGES, 3)).toEqual(['a.jpg', 'c.jpg']);
    });

    it('does not ask for the same picture twice in a two-image gallery', () => {
      // WHY: with two images, forward and backward land on the same one. Two identical
      // preload requests is one wasted request on every step.
      expect(neighbourImages(['a.jpg', 'b.jpg'], 0)).toEqual(['b.jpg']);
    });

    it('has nothing to preload for a single image', () => {
      expect(neighbourImages(['a.jpg'], 0)).toEqual([]);
    });
  });
});
