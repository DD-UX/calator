import { render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createReview } from '@calator/sdk/reviews';
import { toast } from '@calator/ui/components/Toast';

import { makeReview, makeReviewableStay } from '~/test/fixtures.ts';

import { ReviewsWriteDialog } from './ReviewsWriteDialog.tsx';

vi.mock('@calator/sdk/reviews', () => ({
  createReview: vi.fn(),
}));

vi.mock('@calator/ui/components/Toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const mockCreateReview = vi.mocked(createReview);

const reviewable = makeReviewableStay({ checkIn: '2026-04-12', checkOut: '2026-04-16' });

const BODY = 'The staircase is steep and the tiles are worth every step of it.';

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Write review for Alfama Tile House' }));

  return screen.findByText('Review Alfama Tile House');
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: '5 stars' }));
  await user.type(screen.getByLabelText('Your review'), BODY);
}

describe('ReviewsWriteDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gives its trigger a name that survives being read out of context', () => {
    // "To review" renders one of these per finished trip. Three buttons all called "Write
    // review" are indistinguishable to anyone listing the page's controls rather than
    // reading the card above each one — so the accessible name carries the stay while the
    // visible word stays short.
    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);

    const trigger = screen.getByRole('button', { name: 'Write review for Alfama Tile House' });

    expect(trigger).toHaveTextContent('Write review');
  });

  it('names the stay and the trip, so the right review lands on the right place', async () => {
    const user = userEvent.setup();

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);

    await open(user);

    expect(screen.getByText(/You stayed 12 – 16 Apr 2026 in Lisbon/)).toBeInTheDocument();
  });

  it("asks for a star in a sentence a person wrote, not in zod's", async () => {
    // `RatingSchema` also parses rows coming out of the database, so it carries no human
    // message — and its default, "Too small: expected number to be >=1", used to be what
    // a guest who had not clicked a star was shown.
    const user = userEvent.setup();

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);
    await open(user);

    await user.type(screen.getByLabelText('Your review'), BODY);
    await user.click(screen.getByRole('button', { name: 'Submit review' }));

    expect(await screen.findByText('Pick a rating — one to five stars.')).toBeInTheDocument();
    expect(mockCreateReview).not.toHaveBeenCalled();
  });

  it('refreshes the lists BEFORE it closes, so the tab never shows the stay it just lost', async () => {
    // The ordering is the point. Closing first would leave the card underneath on screen
    // until the refresh landed, and a failed refresh would be invisible behind a
    // cheerfully dismissed dialog.
    const user = userEvent.setup();
    let settle = () => {};
    const onWritten = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    mockCreateReview.mockResolvedValue({ outcome: 'published', review: makeReview() });

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={onWritten} />);
    await open(user);
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Submit review' }));

    await waitFor(() => expect(onWritten).toHaveBeenCalledOnce());
    expect(mockCreateReview).toHaveBeenCalledWith('stay_alfama', { rating: 5, body: BODY });
    expect(screen.getByText('Review Alfama Tile House')).toBeInTheDocument();

    settle();

    await waitForElementToBeRemoved(() => screen.queryByText('Review Alfama Tile House'));
    expect(toast.success).toHaveBeenCalledOnce();
  });

  it('says a held review is held rather than dressing it up as live', async () => {
    // 202 is the review being ACCEPTED, not refused. Calling it a failure makes the author
    // write it again — which the endpoint then rejects for already existing.
    const user = userEvent.setup();
    mockCreateReview.mockResolvedValue({ outcome: 'held', message: 'A moderator will look.' });

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);
    await open(user);
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Submit review' }));

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith('Your review is with a moderator.', {
        description: 'A moderator will look.',
      }),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('keeps the dialog open when the server refuses, so the writing is not lost', async () => {
    const user = userEvent.setup();
    mockCreateReview.mockRejectedValue(new Error('You already reviewed this stay.'));

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);
    await open(user);
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Submit review' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('You already reviewed this stay.'),
    );
    expect(screen.getByText('Review Alfama Tile House')).toBeInTheDocument();
    expect(screen.getByLabelText('Your review')).toHaveValue(BODY);
  });

  it('clears itself on close, not on open', async () => {
    // Resetting as it OPENS would wipe a half-written review the instant somebody reopened
    // a dialog they had dismissed by mistake.
    const user = userEvent.setup();

    render(<ReviewsWriteDialog reviewable={reviewable} onWritten={vi.fn()} />);
    await open(user);
    await user.type(screen.getByLabelText('Your review'), BODY);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitForElementToBeRemoved(() => screen.queryByText('Review Alfama Tile House'));

    await open(user);
    expect(screen.getByLabelText('Your review')).toHaveValue('');
  });
});
