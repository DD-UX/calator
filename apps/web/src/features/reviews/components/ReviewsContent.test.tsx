import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { REVIEWS_TAB } from '../constants/reviews-tab.constants.ts';
import { ReviewsContent } from './ReviewsContent.tsx';

const useReviewsMock = vi.fn();

vi.mock('../context/Reviews.context.tsx', () => ({
  useReviews: () => useReviewsMock(),
}));

// The panels have their own tests; the shell only decides which one is mounted.
vi.mock('./ReviewsToReviewTab.tsx', () => ({
  ReviewsToReviewTab: () => <div>to review panel</div>,
}));

vi.mock('./ReviewsWrittenTab.tsx', () => ({
  ReviewsWrittenTab: () => <div>written panel</div>,
}));

vi.mock('./ReviewsAboutYouTab.tsx', () => ({
  ReviewsAboutYouTab: () => <div>about you panel</div>,
}));

describe('ReviewsContent', () => {
  it('titles the page at h2 — the brand owns h1', () => {
    useReviewsMock.mockReturnValue({ tab: REVIEWS_TAB.toReview, selectTab: vi.fn() });

    render(<ReviewsContent />);

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'My reviews' })).toBeInTheDocument();
  });

  it('offers all three tabs', () => {
    useReviewsMock.mockReturnValue({ tab: REVIEWS_TAB.toReview, selectTab: vi.fn() });

    render(<ReviewsContent />);

    expect(screen.getByRole('tab', { name: 'To review' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Written' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'About you' })).toBeInTheDocument();
  });

  it('mounts the panel the URL asked for, and only that one', () => {
    // The tab is read from the address, not from local state — so a shared or reloaded
    // `/reviews?tab=written` opens where the sender left it.
    useReviewsMock.mockReturnValue({ tab: REVIEWS_TAB.written, selectTab: vi.fn() });

    render(<ReviewsContent />);

    expect(screen.getByText('written panel')).toBeInTheDocument();
    expect(screen.queryByText('to review panel')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Written' })).toHaveAttribute('aria-selected', 'true');
  });

  it('hands the picked tab to the context rather than keeping a second copy of it', async () => {
    // There is exactly one "current tab" in this feature and it lives in the URL. The shell
    // reports the click; it does not remember it.
    const selectTab = vi.fn();
    useReviewsMock.mockReturnValue({ tab: REVIEWS_TAB.toReview, selectTab });

    render(<ReviewsContent />);

    await userEvent.click(screen.getByRole('tab', { name: 'About you' }));

    expect(selectTab).toHaveBeenCalledWith('about-you');
  });
});
