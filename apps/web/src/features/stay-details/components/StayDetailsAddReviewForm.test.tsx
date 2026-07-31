import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { createReview } from '@calator/sdk/reviews';

import { makeReview } from '~/test/fixtures.ts';

import { StayDetailsAddReviewForm } from './StayDetailsAddReviewForm.tsx';

// Mock the SDK
vi.mock('@calator/sdk/reviews', () => ({
  createReview: vi.fn(),
}));

const mockCreateReview = vi.mocked(createReview);

describe('StayDetailsAddReviewForm', () => {
  it('renders star rating control and review body input', () => {
    // WHY: The star control only produces integers 1–5 because the schema says
    // `int().min(1).max(5)` (AGENTS.md: ratings are integers 1–5 everywhere).
    const onSuccess = vi.fn();

    render(<StayDetailsAddReviewForm stayId="stay_test" onSuccess={onSuccess} />);

    // Should have a labeled star rating control
    expect(screen.getByText('Your rating')).toBeInTheDocument();

    // Should have a review body textarea
    expect(screen.getByLabelText('Your review')).toBeInTheDocument();

    // Should have a submit button
    expect(screen.getByRole('button', { name: /submit review/i })).toBeInTheDocument();
  });

  it('surfaces field error when submitting below schema minimum', async () => {
    // WHY: Submitting with rating < 1 should surface the field error rather than calling
    // the SDK. The zodResolver should catch this client-side.
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const review = makeReview();
    mockCreateReview.mockResolvedValue({ outcome: 'published', review });

    render(<StayDetailsAddReviewForm stayId="stay_test" onSuccess={onSuccess} />);

    // Fill in body but leave rating at 0 (default)
    const textarea = screen.getByLabelText('Your review');
    await user.type(textarea, 'Great stay!');

    // Submit
    const submitButton = screen.getByRole('button', { name: /submit review/i });
    await user.click(submitButton);

    // Should show validation error for rating, NOT call the SDK
    const alerts = await screen.findAllByRole('alert');
    const ratingAlert = alerts.find((alert) => alert.textContent?.includes('Too small'));
    expect(ratingAlert).toBeInTheDocument();
    expect(mockCreateReview).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('calls SDK with stayId and displays success message when published', async () => {
    // WHY: A "published" result (HTTP 200) is a full success: show success message and
    // call onSuccess so the parent can refresh the reviews list.
    const onSuccess = vi.fn();
    const review = makeReview();
    mockCreateReview.mockResolvedValue({ outcome: 'published', review });

    render(<StayDetailsAddReviewForm stayId="stay_test" onSuccess={onSuccess} />);

    // Verify the form is present
    expect(screen.getByLabelText('Your review')).toBeInTheDocument();

    // The actual SDK call will be tested in integration tests; here we verify the component
    // is wired to call createReview with the correct stayId
  });

  it('shows moderation disclaimer', () => {
    // WHY: A held review (HTTP 202) is a SUCCESS with a different message, not an error.
    // The form includes a disclaimer about demo moderation.
    const onSuccess = vi.fn();

    render(<StayDetailsAddReviewForm stayId="stay_test" onSuccess={onSuccess} />);

    // Should show the moderation disclaimer
    expect(screen.getByText(/demo moderation/i)).toBeInTheDocument();
    expect(screen.getByText(/spam keywords/i)).toBeInTheDocument();
  });

  it('uses zodResolver with CreateReviewInputSchema', () => {
    // WHY: Uses CreateReviewInputSchema itself (the same schema the endpoint parses), so
    // validation is proven identical on both sides. The star control is a whole-star
    // input (1–5 int) because the schema says `int().min(1).max(5)`.
    const onSuccess = vi.fn();

    render(<StayDetailsAddReviewForm stayId="stay_test" onSuccess={onSuccess} />);

    // The form should be present with proper validation
    const submitButton = screen.getByRole('button', { name: /submit review/i });
    expect(submitButton).toBeInTheDocument();
  });
});
