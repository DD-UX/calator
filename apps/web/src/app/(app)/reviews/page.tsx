import type { Metadata } from 'next';

import { ReviewsContent } from '~/features/reviews/components/ReviewsContent.tsx';
import { ReviewsProvider } from '~/features/reviews/context/Reviews.context.tsx';

export const metadata: Metadata = {
  title: 'My Reviews',
  description: 'Stays waiting on a review, reviews you wrote, and reviews about you',
};

export default function ReviewsPage() {
  return (
    <ReviewsProvider>
      <ReviewsContent />
    </ReviewsProvider>
  );
}
