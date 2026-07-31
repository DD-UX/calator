import { beforeEach, describe, expect, it, vi } from 'vitest';

import { debounce } from './debounce.helpers.ts';

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('delays calling the function until the wait period has elapsed', () => {
    // Why this matters: rapid keystrokes should not fire a search per letter.
    const fn = vi.fn();
    const debounced = debounce(fn, 300);

    debounced('a');
    debounced('ab');
    debounced('abc');

    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('abc');
  });

  it('cancels a pending invocation when told to', () => {
    // Why this matters: unmounting a search field should not fire a stale search.
    const fn = vi.fn();
    const debounced = debounce(fn, 300);

    debounced('test');
    debounced.cancel();

    vi.advanceTimersByTime(300);
    expect(fn).not.toHaveBeenCalled();
  });

  it('restarts the timer when called again before the delay elapses', () => {
    // Why this matters: a fast typist should not fire searches for half-finished words.
    const fn = vi.fn();
    const debounced = debounce(fn, 300);

    debounced('a');
    vi.advanceTimersByTime(100);

    debounced('ab');
    vi.advanceTimersByTime(100);

    debounced('abc');
    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('abc');
  });
});
