'use client';

import Image from 'next/image';

import type { StayModel } from '@calator/schemas/stay';
import { FlexItem } from '@calator/ui/components/FlexItem';

/**
 * A compact stay card for the confirmation summary — image, name, city. Not interactive,
 * purely informational. The link to the stay details is elsewhere on the page.
 */

export interface ConfirmationStayCardProps {
  stay: StayModel;
}

export function ConfirmationStayCard({ stay }: ConfirmationStayCardProps) {
  const imageUrl = stay.images[0] ?? 'https://picsum.photos/seed/default/400/300';

  return (
    <FlexItem gap="md">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md">
        <Image src={imageUrl} alt="" fill className="object-cover" sizes="80px" />
      </div>
      <FlexItem direction="col" gap="xs">
        <h4 className="text-ink font-semibold">{stay.name}</h4>
        <p className="text-ink-muted text-sm">
          {stay.city}, {stay.country}
        </p>
      </FlexItem>
    </FlexItem>
  );
}
