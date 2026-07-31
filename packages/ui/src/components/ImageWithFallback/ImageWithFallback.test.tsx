import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImageWithFallback } from './ImageWithFallback.tsx';

/**
 * jsdom never loads images — it fires neither `load` nor `error` on its own — so the
 * transitions are driven with `fireEvent`. That is not a workaround around a limitation
 * but the honest way to test this component: the real trigger IS a DOM event, and firing
 * it exercises the same handler a browser would.
 */
describe('ImageWithFallback', () => {
  it('exposes exactly one image to assistive tech while loading', () => {
    render(<ImageWithFallback src="https://example.test/lisbon.jpg" alt="A terrace in Lisbon" />);

    // One, not two: the pulsing placeholder is `aria-hidden`, so it must not appear here.
    // The regression this pins is a placeholder that announces itself as a second picture
    // called "Loading A terrace in Lisbon".
    expect(screen.getAllByRole('img', { hidden: false })).toHaveLength(1);
    expect(screen.queryByLabelText(/loading/i)).not.toBeInTheDocument();
  });

  it('hides the image until it has loaded, then reveals it', () => {
    render(<ImageWithFallback src="https://example.test/lisbon.jpg" alt="A terrace in Lisbon" />);

    const image = screen.getByAltText('A terrace in Lisbon');
    expect(image).toHaveClass('hidden');

    fireEvent.load(image);

    expect(image).not.toHaveClass('hidden');
  });

  it('falls back to a labelled gradient when the image errors', () => {
    render(<ImageWithFallback src="https://example.test/broken.jpg" alt="A terrace in Lisbon" />);

    fireEvent.error(screen.getByAltText('A terrace in Lisbon'));

    const fallback = screen.getByRole('img', { name: 'A terrace in Lisbon' });
    // The <img> is gone and the gradient div has taken over the alt text — the user still
    // learns what the picture was of, which is all the picture ever told them.
    expect(fallback.tagName).toBe('DIV');
    // Read off the attribute rather than through `toHaveStyle`, which compares resolved
    // values and cannot take an asymmetric matcher — and the exact gradient is not the
    // point here. What matters is that a token-based gradient was painted at all.
    expect(fallback.getAttribute('style')).toContain('linear-gradient');
    expect(fallback.getAttribute('style')).toContain('var(--cal-');
  });

  it('renders the fallback immediately when src is empty', () => {
    render(<ImageWithFallback src="" alt="A terrace in Lisbon" />);

    expect(screen.getByRole('img', { name: 'A terrace in Lisbon' }).tagName).toBe('DIV');
  });

  it('gives the same src the same gradient across separate mounts', () => {
    const { unmount } = render(<ImageWithFallback src="stay-42" alt="Stay 42" />);
    const first = screen.getByRole('img').getAttribute('style');
    unmount();

    render(<ImageWithFallback src="stay-42" alt="Stay 42" />);
    const second = screen.getByRole('img').getAttribute('style');

    expect(first).toBe(second);
  });
});
