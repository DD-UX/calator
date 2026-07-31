import type { ReviewStatusType } from './constants.ts';
import { REVIEW_STATUS } from './constants.ts';

/**
 * Deliberately naive moderation: a blocklist and a couple of shape heuristics.
 *
 * It is here to make the *flow* real — a submitted review can come back "held for
 * review" instead of appearing, and the UI has to say so — not to pretend at content
 * safety. Real moderation is a service, and this is a demo; the honest move is a
 * mechanism that is obviously a stand-in rather than one that looks like more than it
 * is. Framed as a mock in the UI.
 *
 * Pure and synchronous so it can be unit-tested and shared by the route handler and
 * the seed (which needs a few deterministically flagged rows).
 */

const BLOCKLIST = [
  'scam',
  'spam',
  'fraud',
  'crypto',
  'viagra',
  'click here',
  'free money',
  'wire transfer',
] as const;

export const MODERATION_REASON = {
  blocklist: 'blocklist',
  shouting: 'shouting',
  linkfarm: 'linkfarm',
} as const;

export type ModerationReasonType = (typeof MODERATION_REASON)[keyof typeof MODERATION_REASON];

export interface ModerationVerdict {
  status: ReviewStatusType;
  reason?: ModerationReasonType;
}

const URL_PATTERN = /https?:\/\//gi;

export function moderateReviewBody(body: string): ModerationVerdict {
  const normalized = body.toLowerCase();

  const hit = BLOCKLIST.find((term) => normalized.includes(term));
  if (hit) {
    return { status: REVIEW_STATUS.flagged, reason: MODERATION_REASON.blocklist };
  }

  // Two or more links in a short review is an advert, not an opinion.
  if ((body.match(URL_PATTERN) ?? []).length >= 2) {
    return { status: REVIEW_STATUS.flagged, reason: MODERATION_REASON.linkfarm };
  }

  // Mostly-capitals, but only once there is enough text for that to mean something —
  // "OK" and "WOW" are not shouting, they are short.
  const letters = body.replace(/[^a-z]/gi, '');
  if (letters.length >= 25) {
    const upper = body.replace(/[^A-Z]/g, '').length;
    if (upper / letters.length > 0.7) {
      return { status: REVIEW_STATUS.flagged, reason: MODERATION_REASON.shouting };
    }
  }

  return { status: REVIEW_STATUS.published };
}
