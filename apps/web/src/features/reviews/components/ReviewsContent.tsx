'use client';

import type { ComponentType } from 'react';

import { FlexItem } from '@calator/ui/components/FlexItem';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@calator/ui/components/Tabs';

import type { ReviewsTabType } from '../constants/reviews-tab.constants.ts';
import { REVIEWS_TAB, REVIEWS_TAB_LABEL } from '../constants/reviews-tab.constants.ts';
import { useReviews } from '../context/Reviews.context.tsx';
import { ReviewsAboutYouTab } from './ReviewsAboutYouTab.tsx';
import { ReviewsToReviewTab } from './ReviewsToReviewTab.tsx';
import { ReviewsWrittenTab } from './ReviewsWrittenTab.tsx';

/**
 * The shell: one heading, one tab strip, three panels.
 *
 * The panels are a lookup keyed by the tab value rather than three hand-written
 * `TabsContent` blocks. That is not brevity for its own sake — a `Record<ReviewsTabType, …>`
 * means the day a fourth tab is added to `REVIEWS_TAB`, this file stops compiling until it
 * has a panel. The hand-written version would compile happily and render an empty tab.
 *
 * `<h2>`, not `<h1>`: the brand owns the only `<h1>` on every page (see AGENTS.md).
 *
 * No counts on the triggers. A count would be genuinely useful on "To review" — but the
 * three feeds land at different moments, so the numbers would appear one at a time and
 * resize the strip under a finger already moving toward it. A tab that moves while being
 * tapped is worse than a tab that doesn't count.
 */

const REVIEWS_TAB_PANEL: Record<ReviewsTabType, ComponentType> = {
  [REVIEWS_TAB.toReview]: ReviewsToReviewTab,
  [REVIEWS_TAB.written]: ReviewsWrittenTab,
  [REVIEWS_TAB.aboutYou]: ReviewsAboutYouTab,
};

const REVIEWS_TABS = Object.values(REVIEWS_TAB);

export function ReviewsContent() {
  const { tab, selectTab } = useReviews();

  // `max-w-3xl` and not the `4xl` this opened on. Two tabs here are prose — a review body
  // and a host's note — and 848px is past the measure where an eye reliably finds the next
  // line. The third tab pays for the width twice: a "To review" row carries a photo, a name
  // and a date, so stretching it left a quarter-screen of nothing between the stay and the
  // button that acts on it, which is what made a list of trips read as a database table.
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <FlexItem direction="col" gap="lg">
        <FlexItem direction="col" gap="xs">
          <h2 className="text-ink text-2xl font-semibold">My reviews</h2>
          <p className="text-ink-muted text-sm">
            Everything you owe, everything you said, and what your hosts said back.
          </p>
        </FlexItem>

        <Tabs value={tab} onValueChange={selectTab}>
          <FlexItem direction="col" gap="lg">
            <TabsList className="self-start">
              {REVIEWS_TABS.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {REVIEWS_TAB_LABEL[value]}
                </TabsTrigger>
              ))}
            </TabsList>

            {REVIEWS_TABS.map((value) => {
              const Panel = REVIEWS_TAB_PANEL[value];

              return (
                <TabsContent key={value} value={value}>
                  <Panel />
                </TabsContent>
              );
            })}
          </FlexItem>
        </Tabs>
      </FlexItem>
    </div>
  );
}
